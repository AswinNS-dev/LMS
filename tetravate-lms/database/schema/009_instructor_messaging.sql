-- TETRAVATE LMS - Step 10: Instructor & Shared Messaging Foundation
-- Idempotent PostgreSQL migration for multi-tenant instructor-learner messaging.

-- 1. Conversations
CREATE TABLE IF NOT EXISTS conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
  subject VARCHAR(255),
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
    CHECK (status IN ('ACTIVE', 'ARCHIVED')),
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversations_org_status_activity
  ON conversations(organization_id, status, last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversations_course_id
  ON conversations(course_id);
CREATE INDEX IF NOT EXISTS idx_conversations_created_by
  ON conversations(created_by);

CREATE OR REPLACE FUNCTION enforce_conversation_org()
RETURNS TRIGGER AS $$
DECLARE
  creator_org UUID;
  course_org UUID;
BEGIN
  SELECT organization_id INTO creator_org FROM users WHERE id = NEW.created_by;
  IF creator_org IS NULL OR creator_org <> NEW.organization_id THEN
    RAISE EXCEPTION 'conversations.created_by (%) does not belong to organization %',
      NEW.created_by, NEW.organization_id;
  END IF;

  IF NEW.course_id IS NOT NULL THEN
    SELECT organization_id INTO course_org FROM courses WHERE id = NEW.course_id;
    IF course_org IS NULL OR course_org <> NEW.organization_id THEN
      RAISE EXCEPTION 'conversations.course_id (%) does not belong to organization %',
        NEW.course_id, NEW.organization_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_conversations_org_check ON conversations;
CREATE TRIGGER trg_conversations_org_check
  BEFORE INSERT OR UPDATE OF organization_id, course_id, created_by ON conversations
  FOR EACH ROW EXECUTE FUNCTION enforce_conversation_org();

-- 2. Conversation Participants (per-participant read state via last_read_at)
CREATE TABLE IF NOT EXISTS conversation_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  participant_role VARCHAR(30) NOT NULL
    CHECK (participant_role IN ('PLATFORM_ADMIN', 'ORG_ADMIN', 'INSTRUCTOR', 'LEARNER')),
  last_read_at TIMESTAMPTZ,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (conversation_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_conv_participants_user_org
  ON conversation_participants(user_id, organization_id);
CREATE INDEX IF NOT EXISTS idx_conv_participants_conv_id
  ON conversation_participants(conversation_id);

CREATE OR REPLACE FUNCTION enforce_participant_org()
RETURNS TRIGGER AS $$
DECLARE
  conv_org UUID;
  user_org UUID;
BEGIN
  SELECT organization_id INTO conv_org FROM conversations WHERE id = NEW.conversation_id;
  IF conv_org IS NULL OR conv_org <> NEW.organization_id THEN
    RAISE EXCEPTION 'conversation_participants.conversation_id (%) does not belong to organization %',
      NEW.conversation_id, NEW.organization_id;
  END IF;

  SELECT organization_id INTO user_org FROM users WHERE id = NEW.user_id;
  IF user_org IS NULL OR user_org <> NEW.organization_id THEN
    RAISE EXCEPTION 'conversation_participants.user_id (%) does not belong to organization %',
      NEW.user_id, NEW.organization_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_conv_participants_org_check ON conversation_participants;
CREATE TRIGGER trg_conv_participants_org_check
  BEFORE INSERT OR UPDATE OF conversation_id, organization_id, user_id ON conversation_participants
  FOR EACH ROW EXECUTE FUNCTION enforce_participant_org();

-- 3. Messages
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  content TEXT NOT NULL CHECK (length(btrim(content)) > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_conv_created
  ON messages(conversation_id, created_at ASC, id ASC);
CREATE INDEX IF NOT EXISTS idx_messages_sender_id
  ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_org_id
  ON messages(organization_id);

CREATE OR REPLACE FUNCTION enforce_message_integrity()
RETURNS TRIGGER AS $$
DECLARE
  conv_org UUID;
  is_member BOOLEAN;
BEGIN
  SELECT organization_id INTO conv_org FROM conversations WHERE id = NEW.conversation_id;
  IF conv_org IS NULL OR conv_org <> NEW.organization_id THEN
    RAISE EXCEPTION 'messages.conversation_id (%) does not belong to organization %',
      NEW.conversation_id, NEW.organization_id;
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM conversation_participants
    WHERE conversation_id = NEW.conversation_id
      AND organization_id = NEW.organization_id
      AND user_id = NEW.sender_id
  ) INTO is_member;

  IF NOT is_member THEN
    RAISE EXCEPTION 'messages.sender_id (%) is not a participant of conversation %',
      NEW.sender_id, NEW.conversation_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_messages_integrity_check ON messages;
CREATE TRIGGER trg_messages_integrity_check
  BEFORE INSERT OR UPDATE OF conversation_id, organization_id, sender_id ON messages
  FOR EACH ROW EXECUTE FUNCTION enforce_message_integrity();
