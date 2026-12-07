-- TETRAVATE LMS - Instructor Notification Center (Additive Migration)
-- Reuses the shared `notifications` table from 003_learner_module.sql.
-- Safe & idempotent: adds instructor metadata/deduplication columns, indexes,
-- and event-driven triggers for genuinely observable Instructor events.

BEGIN;

-- 1. Additive columns on notifications for entity linking & duplicate prevention
ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS related_entity_type VARCHAR(50);

ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS related_entity_id UUID;

ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS event_key VARCHAR(160);

-- 2. Indexes for chronological listing, unread counts, and duplicate prevention
CREATE INDEX IF NOT EXISTS idx_notifications_user_org_read
  ON notifications(user_id, organization_id, is_read, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_notifications_user_event_key
  ON notifications(user_id, event_key)
  WHERE event_key IS NOT NULL;

-- 3. Trigger: New learner enrollment -> notify course instructor
CREATE OR REPLACE FUNCTION notify_instructor_new_enrollment()
RETURNS TRIGGER AS $$
DECLARE
  v_instructor_id UUID;
  v_course_title VARCHAR(255);
  v_learner_name TEXT;
BEGIN
  IF COALESCE(NEW.status, 'ACTIVE') <> 'ACTIVE' THEN
    RETURN NEW;
  END IF;

  SELECT instructor_id, title
  INTO v_instructor_id, v_course_title
  FROM courses
  WHERE id = NEW.course_id AND organization_id = NEW.organization_id;

  IF v_instructor_id IS NULL OR v_instructor_id = NEW.user_id THEN
    RETURN NEW;
  END IF;

  SELECT TRIM(COALESCE(first_name, '') || ' ' || COALESCE(last_name, ''))
  INTO v_learner_name
  FROM users
  WHERE id = NEW.user_id;

  INSERT INTO notifications (
    user_id, organization_id, type, title, message, link,
    related_entity_type, related_entity_id, event_key
  )
  VALUES (
    v_instructor_id,
    NEW.organization_id,
    'NEW_ENROLLMENT',
    'New learner enrolled',
    COALESCE(NULLIF(v_learner_name, ''), 'A learner') || ' enrolled in "' || COALESCE(v_course_title, 'your course') || '".',
    '/instructor/learners/' || NEW.user_id,
    'ENROLLMENT',
    NEW.id,
    'enrollment:' || NEW.id
  )
  ON CONFLICT (user_id, event_key) WHERE event_key IS NOT NULL DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_notify_instructor_new_enrollment ON enrollments;
CREATE TRIGGER trg_notify_instructor_new_enrollment
  AFTER INSERT OR UPDATE OF status ON enrollments
  FOR EACH ROW
  EXECUTE FUNCTION notify_instructor_new_enrollment();

-- 4. Trigger: Assignment submitted -> notify course instructor
CREATE OR REPLACE FUNCTION notify_instructor_assignment_submission()
RETURNS TRIGGER AS $$
DECLARE
  v_instructor_id UUID;
  v_assignment_title VARCHAR(255);
  v_learner_name TEXT;
BEGIN
  IF NEW.status NOT IN ('SUBMITTED', 'RESUBMITTED') THEN
    RETURN NEW;
  END IF;

  SELECT COALESCE(a.created_by, c.instructor_id), a.title
  INTO v_instructor_id, v_assignment_title
  FROM assignments a
  INNER JOIN courses c ON c.id = a.course_id
  WHERE a.id = NEW.assignment_id AND a.organization_id = NEW.organization_id;

  IF v_instructor_id IS NULL OR v_instructor_id = NEW.learner_id THEN
    RETURN NEW;
  END IF;

  SELECT TRIM(COALESCE(first_name, '') || ' ' || COALESCE(last_name, ''))
  INTO v_learner_name
  FROM users
  WHERE id = NEW.learner_id;

  INSERT INTO notifications (
    user_id, organization_id, type, title, message, link,
    related_entity_type, related_entity_id, event_key
  )
  VALUES (
    v_instructor_id,
    NEW.organization_id,
    'ASSIGNMENT_SUBMISSION',
    'Assignment submission ready for grading',
    COALESCE(NULLIF(v_learner_name, ''), 'A learner') || ' submitted "' || COALESCE(v_assignment_title, 'an assignment') || '".',
    '/instructor/submissions/' || NEW.id,
    'ASSIGNMENT_SUBMISSION',
    NEW.id,
    'assignment_submission:' || NEW.id || ':' || NEW.status
  )
  ON CONFLICT (user_id, event_key) WHERE event_key IS NOT NULL DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_notify_instructor_assignment_submission ON assignment_submissions;
CREATE TRIGGER trg_notify_instructor_assignment_submission
  AFTER INSERT OR UPDATE OF status ON assignment_submissions
  FOR EACH ROW
  EXECUTE FUNCTION notify_instructor_assignment_submission();

-- 5. Trigger: Quiz attempt submitted -> notify course instructor
CREATE OR REPLACE FUNCTION notify_instructor_quiz_attempt()
RETURNS TRIGGER AS $$
DECLARE
  v_instructor_id UUID;
  v_quiz_title VARCHAR(255);
  v_learner_name TEXT;
BEGIN
  IF NEW.status NOT IN ('SUBMITTED', 'COMPLETED') THEN
    RETURN NEW;
  END IF;

  SELECT COALESCE(q.created_by, c.instructor_id), q.title
  INTO v_instructor_id, v_quiz_title
  FROM quizzes q
  INNER JOIN courses c ON c.id = q.course_id
  WHERE q.id = NEW.quiz_id AND q.organization_id = NEW.organization_id;

  IF v_instructor_id IS NULL OR v_instructor_id = NEW.learner_id THEN
    RETURN NEW;
  END IF;

  SELECT TRIM(COALESCE(first_name, '') || ' ' || COALESCE(last_name, ''))
  INTO v_learner_name
  FROM users
  WHERE id = NEW.learner_id;

  INSERT INTO notifications (
    user_id, organization_id, type, title, message, link,
    related_entity_type, related_entity_id, event_key
  )
  VALUES (
    v_instructor_id,
    NEW.organization_id,
    'ASSESSMENT_SUBMISSION',
    'Quiz attempt submitted',
    COALESCE(NULLIF(v_learner_name, ''), 'A learner') || ' completed an attempt for "' || COALESCE(v_quiz_title, 'quiz') || '".',
    '/instructor/attempts/' || NEW.id,
    'QUIZ_ATTEMPT',
    NEW.id,
    'quiz_attempt:' || NEW.id
  )
  ON CONFLICT (user_id, event_key) WHERE event_key IS NOT NULL DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_notify_instructor_quiz_attempt ON quiz_attempts;
CREATE TRIGGER trg_notify_instructor_quiz_attempt
  AFTER INSERT OR UPDATE OF status ON quiz_attempts
  FOR EACH ROW
  EXECUTE FUNCTION notify_instructor_quiz_attempt();

-- 6. Trigger: New message received -> notify instructor participants (excluding sender)
CREATE OR REPLACE FUNCTION notify_instructor_new_message()
RETURNS TRIGGER AS $$
DECLARE
  v_sender_name TEXT;
  v_subject VARCHAR(255);
  v_participant RECORD;
BEGIN
  SELECT TRIM(COALESCE(first_name, '') || ' ' || COALESCE(last_name, ''))
  INTO v_sender_name
  FROM users
  WHERE id = NEW.sender_id;

  SELECT subject INTO v_subject FROM conversations WHERE id = NEW.conversation_id;

  FOR v_participant IN
    SELECT cp.user_id
    FROM conversation_participants cp
    WHERE cp.conversation_id = NEW.conversation_id
      AND cp.organization_id = NEW.organization_id
      AND cp.participant_role = 'INSTRUCTOR'
      AND cp.user_id <> NEW.sender_id
  LOOP
    INSERT INTO notifications (
      user_id, organization_id, type, title, message, link,
      related_entity_type, related_entity_id, event_key
    )
    VALUES (
      v_participant.user_id,
      NEW.organization_id,
      'NEW_MESSAGE',
      'New message from ' || COALESCE(NULLIF(v_sender_name, ''), 'Learner'),
      COALESCE(NULLIF(v_subject, ''), 'Direct message') || ': ' || LEFT(COALESCE(NEW.body, ''), 110),
      '/instructor/messages?conversationId=' || NEW.conversation_id,
      'MESSAGE',
      NEW.id,
      'message:' || NEW.id
    )
    ON CONFLICT (user_id, event_key) WHERE event_key IS NOT NULL DO NOTHING;
  END LOOP;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_notify_instructor_new_message ON messages;
CREATE TRIGGER trg_notify_instructor_new_message
  AFTER INSERT ON messages
  FOR EACH ROW
  EXECUTE FUNCTION notify_instructor_new_message();

COMMIT;

-- ---------------------------------------------------------------------------
-- Documented Rollback:
--   DROP TRIGGER IF EXISTS trg_notify_instructor_new_message ON messages;
--   DROP TRIGGER IF EXISTS trg_notify_instructor_quiz_attempt ON quiz_attempts;
--   DROP TRIGGER IF EXISTS trg_notify_instructor_assignment_submission ON assignment_submissions;
--   DROP TRIGGER IF EXISTS trg_notify_instructor_new_enrollment ON enrollments;
--   DROP FUNCTION IF EXISTS notify_instructor_new_message();
--   DROP FUNCTION IF EXISTS notify_instructor_quiz_attempt();
--   DROP FUNCTION IF EXISTS notify_instructor_assignment_submission();
--   DROP FUNCTION IF EXISTS notify_instructor_new_enrollment();
--   DROP INDEX IF EXISTS idx_notifications_user_event_key;
--   DROP INDEX IF EXISTS idx_notifications_user_org_read;
--   ALTER TABLE notifications DROP COLUMN IF EXISTS event_key;
--   ALTER TABLE notifications DROP COLUMN IF EXISTS related_entity_id;
--   ALTER TABLE notifications DROP COLUMN IF EXISTS related_entity_type;
-- ---------------------------------------------------------------------------
