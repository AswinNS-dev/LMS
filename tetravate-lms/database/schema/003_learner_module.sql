-- TETRAVATE LMS V1.0 - Learner Module Schema (Additive Migration)
-- Adds course modules, lessons, learner progress, assessments, certificates,
-- notifications and learner preferences. Existing tables are NOT altered here.
-- Apply after 001_initial_schema.sql and 002_seed_data.sql:
--   psql -U postgres -d tetravate_lms -f database/schema/003_learner_module.sql

BEGIN;

-- ---------------------------------------------------------------------------
-- Course curriculum: modules and lessons
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS course_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  position INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (id, course_id, organization_id)
);

-- Keep compatible when 003_instructor_course_content.sql was applied earlier
ALTER TABLE course_modules ADD COLUMN IF NOT EXISTS position INTEGER NOT NULL DEFAULT 1;
ALTER TABLE course_modules ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE course_modules ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT FALSE;
CREATE UNIQUE INDEX IF NOT EXISTS uq_course_modules_composite ON course_modules(id, course_id, organization_id);

CREATE INDEX IF NOT EXISTS idx_course_modules_course ON course_modules(course_id, position);
CREATE INDEX IF NOT EXISTS idx_course_modules_org ON course_modules(organization_id);

CREATE TABLE IF NOT EXISTS lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id UUID NOT NULL REFERENCES course_modules(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  content_type VARCHAR(20) NOT NULL DEFAULT 'TEXT'
    CHECK (content_type IN ('VIDEO', 'DOCUMENT', 'TEXT')),
  content_url TEXT,
  content_text TEXT,
  estimated_minutes INTEGER,
  position INTEGER NOT NULL DEFAULT 1,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lessons_module ON lessons(module_id, position);
CREATE INDEX IF NOT EXISTS idx_lessons_course ON lessons(course_id);
CREATE INDEX IF NOT EXISTS idx_lessons_org ON lessons(organization_id);

CREATE TABLE IF NOT EXISTS lesson_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  resource_type VARCHAR(20) NOT NULL DEFAULT 'DOCUMENT'
    CHECK (resource_type IN ('DOCUMENT', 'LINK', 'VIDEO')),
  url TEXT NOT NULL,
  is_downloadable BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lesson_resources_lesson ON lesson_resources(lesson_id);

-- ---------------------------------------------------------------------------
-- Learner progress per lesson (resume position + completion)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS lesson_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'IN_PROGRESS'
    CHECK (status IN ('IN_PROGRESS', 'COMPLETED')),
  last_position_seconds INTEGER NOT NULL DEFAULT 0,
  last_accessed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  UNIQUE (user_id, lesson_id)
);

CREATE INDEX IF NOT EXISTS idx_lesson_progress_user_course
  ON lesson_progress(user_id, course_id);
CREATE INDEX IF NOT EXISTS idx_lesson_progress_org ON lesson_progress(organization_id);

-- ---------------------------------------------------------------------------
-- Assessments (quizzes) and attempts
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  instructions TEXT,
  duration_minutes INTEGER,
  passing_score NUMERIC(5, 2) NOT NULL DEFAULT 60.00
    CHECK (passing_score >= 0 AND passing_score <= 100),
  max_attempts INTEGER CHECK (max_attempts IS NULL OR max_attempts > 0),
  available_from TIMESTAMPTZ,
  due_at TIMESTAMPTZ,
  status VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_assessments_course ON assessments(course_id);
CREATE INDEX IF NOT EXISTS idx_assessments_org ON assessments(organization_id);

CREATE TABLE IF NOT EXISTS assessment_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  question_type VARCHAR(20) NOT NULL DEFAULT 'MCQ'
    CHECK (question_type IN ('MCQ', 'TRUE_FALSE')),
  options JSONB NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(options) = 'array'),
  correct_option_index INTEGER,
  explanation TEXT,
  points NUMERIC(6, 2) NOT NULL DEFAULT 1.00,
  position INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_assessment_questions_assessment
  ON assessment_questions(assessment_id, position);

CREATE TABLE IF NOT EXISTS assessment_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'IN_PROGRESS'
    CHECK (status IN ('IN_PROGRESS', 'SUBMITTED')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ,
  score NUMERIC(5, 2),
  passed BOOLEAN,
  earned_points NUMERIC(7, 2),
  total_points NUMERIC(7, 2)
);

CREATE INDEX IF NOT EXISTS idx_assessment_attempts_user
  ON assessment_attempts(user_id, assessment_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_assessment_active_attempt
  ON assessment_attempts(assessment_id, user_id)
  WHERE status = 'IN_PROGRESS';

CREATE TABLE IF NOT EXISTS assessment_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES assessment_attempts(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES assessment_questions(id) ON DELETE CASCADE,
  selected_option_index INTEGER,
  is_correct BOOLEAN NOT NULL DEFAULT FALSE,
  points_awarded NUMERIC(6, 2) NOT NULL DEFAULT 0,
  UNIQUE (attempt_id, question_id)
);

-- ---------------------------------------------------------------------------
-- Certificates and notifications
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  certificate_number VARCHAR(64) NOT NULL UNIQUE,
  status VARCHAR(20) NOT NULL DEFAULT 'ISSUED'
    CHECK (status IN ('ISSUED', 'REVOKED')),
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  download_url TEXT,
  UNIQUE (user_id, course_id)
);

CREATE INDEX IF NOT EXISTS idx_certificates_user ON certificates(user_id);

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  type VARCHAR(40) NOT NULL DEFAULT 'GENERAL',
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  link TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  read_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_notifications_user
  ON notifications(user_id, is_read, created_at DESC);

-- ---------------------------------------------------------------------------
-- Learner preferences (theme + notification preferences)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS learner_preferences (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  email_notifications BOOLEAN NOT NULL DEFAULT TRUE,
  deadline_reminders BOOLEAN NOT NULL DEFAULT TRUE,
  course_updates BOOLEAN NOT NULL DEFAULT TRUE,
  theme VARCHAR(10) NOT NULL DEFAULT 'light'
    CHECK (theme IN ('light', 'dark')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- Event-driven in-app notifications (additive triggers on existing tables)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION notify_learner_enrollment() RETURNS TRIGGER AS $$
DECLARE
  v_course_title VARCHAR(255);
  v_role VARCHAR(30);
BEGIN
  SELECT role INTO v_role FROM users WHERE id = NEW.user_id;
  IF v_role IS DISTINCT FROM 'LEARNER' THEN
    RETURN NEW;
  END IF;

  SELECT title INTO v_course_title FROM courses WHERE id = NEW.course_id;

  INSERT INTO notifications (user_id, organization_id, type, title, message, link)
  VALUES (
    NEW.user_id,
    NEW.organization_id,
    'ENROLLMENT',
    'Enrollment confirmed',
    'You are now enrolled in "' || COALESCE(v_course_title, 'your course') || '". Start learning when you are ready.',
    '/learner/courses/' || NEW.course_id
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_notify_learner_enrollment ON enrollments;
CREATE TRIGGER trg_notify_learner_enrollment
AFTER INSERT ON enrollments
FOR EACH ROW EXECUTE FUNCTION notify_learner_enrollment();

CREATE OR REPLACE FUNCTION notify_learner_certificate() RETURNS TRIGGER AS $$
DECLARE
  v_course_title VARCHAR(255);
BEGIN
  SELECT title INTO v_course_title FROM courses WHERE id = NEW.course_id;

  INSERT INTO notifications (user_id, organization_id, type, title, message, link)
  VALUES (
    NEW.user_id,
    NEW.organization_id,
    'CERTIFICATE',
    'Certificate issued',
    'Congratulations! Your certificate for "' || COALESCE(v_course_title, 'your course') || '" is ready.',
    '/learner/certificates'
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_notify_learner_certificate ON certificates;
CREATE TRIGGER trg_notify_learner_certificate
AFTER INSERT ON certificates
FOR EACH ROW EXECUTE FUNCTION notify_learner_certificate();

COMMIT;
