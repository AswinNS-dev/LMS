-- ===========================================================================
-- TETRAVATE LMS — Supabase design alignment (part 1)
-- Modules 01-05: Foundation, Security, Courses, Enrollment, Assessments
--
-- The application schema (database/schema/*.sql) is the operational contract
-- used by the Express API. This migration adds every table and column from the
-- approved database design (Database design.docx) on top of it without removing
-- or renaming anything the API already depends on. Every statement is
-- idempotent so the file can be re-applied safely.
-- ===========================================================================

-- ###########################################################################
-- MODULE 01 — Foundation: Identity & Organization Management
-- ###########################################################################

ALTER TABLE organizations ADD COLUMN IF NOT EXISTS type VARCHAR(50) NOT NULL DEFAULT 'institution';
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS contact_phone VARCHAR(50);
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS website_url VARCHAR(255);

ALTER TABLE users ADD COLUMN IF NOT EXISTS username VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS full_name VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_provider VARCHAR(50) NOT NULL DEFAULT 'local';
ALTER TABLE users ADD COLUMN IF NOT EXISTS external_id VARCHAR(255);

UPDATE users
   SET full_name = NULLIF(btrim(coalesce(first_name, '') || ' ' || coalesce(last_name, '')), '')
 WHERE full_name IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_users_username ON users (lower(username)) WHERE username IS NOT NULL;

-- Organization membership binds a user to a tenant (supports multi-org users).
CREATE TABLE IF NOT EXISTS organization_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(30) NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'invited', 'suspended', 'inactive')),
  invited_by UUID REFERENCES users(id) ON DELETE SET NULL,
  invited_at TIMESTAMPTZ,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organization_id, user_id)
);

CREATE TABLE IF NOT EXISTS organization_settings (
  organization_id UUID PRIMARY KEY REFERENCES organizations(id) ON DELETE CASCADE,
  timezone VARCHAR(50) NOT NULL DEFAULT 'UTC',
  default_language VARCHAR(10) NOT NULL DEFAULT 'en',
  date_format VARCHAR(20) NOT NULL DEFAULT 'YYYY-MM-DD',
  enable_ai_features BOOLEAN NOT NULL DEFAULT TRUE,
  ai_usage_limit INTEGER,
  notify_email_from VARCHAR(255),
  additional_config JSONB,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS organization_branding (
  organization_id UUID PRIMARY KEY REFERENCES organizations(id) ON DELETE CASCADE,
  logo_url VARCHAR(500),
  favicon_url VARCHAR(500),
  primary_color VARCHAR(7),
  secondary_color VARCHAR(7),
  font_family VARCHAR(100),
  login_banner_url VARCHAR(500),
  custom_css TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS organization_domains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  domain VARCHAR(255) NOT NULL,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  verification_token VARCHAR(255),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (domain)
);

-- Backfill memberships so the design table mirrors existing users immediately.
INSERT INTO organization_memberships (organization_id, user_id, status, joined_at)
SELECT u.organization_id,
       u.id,
       CASE WHEN coalesce(u.is_active, TRUE) THEN 'active' ELSE 'inactive' END,
       u.created_at
  FROM users u
 WHERE u.organization_id IS NOT NULL
ON CONFLICT (organization_id, user_id) DO NOTHING;

-- Keep the membership projection in sync with the users row the API writes.
CREATE OR REPLACE FUNCTION sync_user_membership() RETURNS TRIGGER AS $$
BEGIN
  IF NEW.organization_id IS NULL THEN
    RETURN NEW;
  END IF;

  INSERT INTO organization_memberships (organization_id, user_id, status, joined_at)
  VALUES (
    NEW.organization_id,
    NEW.id,
    CASE WHEN coalesce(NEW.is_active, TRUE) THEN 'active' ELSE 'inactive' END,
    COALESCE(NEW.created_at, NOW())
  )
  ON CONFLICT (organization_id, user_id) DO UPDATE
     SET status = EXCLUDED.status,
         updated_at = NOW();

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_membership_sync ON users;
CREATE TRIGGER trg_users_membership_sync
  AFTER INSERT OR UPDATE OF organization_id, is_active ON users
  FOR EACH ROW EXECUTE FUNCTION sync_user_membership();


-- ###########################################################################
-- MODULE 02 — Security & Access Control (RBAC, sessions, audit)
-- ###########################################################################

CREATE TABLE IF NOT EXISTS roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  name VARCHAR(50) NOT NULL,
  code VARCHAR(50) NOT NULL,
  description TEXT,
  is_system BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_roles_org_code
  ON roles(organization_id, code) WHERE organization_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_roles_system_code
  ON roles(code) WHERE organization_id IS NULL;

CREATE TABLE IF NOT EXISTS permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resource VARCHAR(50) NOT NULL,
  action VARCHAR(50) NOT NULL,
  code VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  is_system BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  granted_by UUID REFERENCES users(id) ON DELETE SET NULL,
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS membership_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  membership_id UUID NOT NULL REFERENCES organization_memberships(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES users(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (membership_id, role_id)
);

CREATE TABLE IF NOT EXISTS user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  refresh_token_hash VARCHAR(255) NOT NULL UNIQUE,
  ip_address INET,
  user_agent VARCHAR(500),
  device_type VARCHAR(50),
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS details JSONB;
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS user_agent VARCHAR(500);

UPDATE audit_logs SET user_id = actor_id WHERE user_id IS NULL AND actor_id IS NOT NULL;


-- ###########################################################################
-- MODULE 03 — Course Management & Content Authoring
-- ###########################################################################

ALTER TABLE courses ADD COLUMN IF NOT EXISTS code VARCHAR(50);
ALTER TABLE courses ADD COLUMN IF NOT EXISTS language VARCHAR(10) NOT NULL DEFAULT 'en';
ALTER TABLE courses ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES users(id) ON DELETE SET NULL;

UPDATE courses SET created_by = instructor_id WHERE created_by IS NULL AND instructor_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS course_instructors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  membership_id UUID NOT NULL REFERENCES organization_memberships(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL DEFAULT 'owner'
    CHECK (role IN ('owner', 'instructor', 'co-instructor')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (course_id, membership_id, role)
);

CREATE TABLE IF NOT EXISTS course_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  version_no INTEGER NOT NULL,
  title VARCHAR(255) NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TIMESTAMPTZ,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (course_id, version_no)
);

CREATE TABLE IF NOT EXISTS course_publications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  version_id UUID NOT NULL REFERENCES course_versions(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'in_review', 'published', 'unpublished')),
  published_at TIMESTAMPTZ,
  published_by UUID REFERENCES users(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_course_publications_active
  ON course_publications(course_id) WHERE status = 'published';

ALTER TABLE course_modules ADD COLUMN IF NOT EXISTS course_version_id UUID REFERENCES course_versions(id) ON DELETE CASCADE;
ALTER TABLE course_modules ADD COLUMN IF NOT EXISTS is_locked BOOLEAN NOT NULL DEFAULT FALSE;

CREATE UNIQUE INDEX IF NOT EXISTS uq_course_modules_version_position
  ON course_modules(course_version_id, position) WHERE course_version_id IS NOT NULL;

ALTER TABLE lessons ADD COLUMN IF NOT EXISTS duration_sec INTEGER;
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS is_preview BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS learning_materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  lesson_id UUID REFERENCES lessons(id) ON DELETE CASCADE,
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(30) NOT NULL
    CHECK (type IN ('pdf', 'video', 'image', 'link', 'document', 'presentation', 'downloadable', 'other')),
  file_url VARCHAR(500) NOT NULL,
  file_size BIGINT,
  mime_type VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT learning_materials_scope_check CHECK (lesson_id IS NOT NULL OR course_id IS NOT NULL)
);


-- ###########################################################################
-- MODULE 04 — Enrollment & Learner Progress
-- ###########################################################################

ALTER TABLE enrollments ADD COLUMN IF NOT EXISTS course_version_id UUID REFERENCES course_versions(id) ON DELETE SET NULL;
ALTER TABLE enrollments ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ;
ALTER TABLE enrollments ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;
ALTER TABLE enrollments ADD COLUMN IF NOT EXISTS grade NUMERIC(5, 2);
ALTER TABLE enrollments ADD COLUMN IF NOT EXISTS is_self_enrolled BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE enrollments DROP CONSTRAINT IF EXISTS enrollments_status_check;
ALTER TABLE enrollments ADD CONSTRAINT enrollments_status_check CHECK (
  status IN ('ACTIVE', 'REMOVED', 'enrolled', 'in_progress', 'completed', 'withdrawn',
             'ENROLLED', 'IN_PROGRESS', 'COMPLETED', 'WITHDRAWN')
);

ALTER TABLE lesson_progress ADD COLUMN IF NOT EXISTS enrollment_id UUID REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE lesson_progress ADD COLUMN IF NOT EXISTS viewed_duration_sec INTEGER NOT NULL DEFAULT 0;
ALTER TABLE lesson_progress ADD COLUMN IF NOT EXISTS completion_percent NUMERIC(5, 2) NOT NULL DEFAULT 0.00;

ALTER TABLE lesson_progress DROP CONSTRAINT IF EXISTS lesson_progress_status_check;
ALTER TABLE lesson_progress ADD CONSTRAINT lesson_progress_status_check CHECK (
  status IN ('IN_PROGRESS', 'COMPLETED', 'NOT_STARTED', 'in_progress', 'completed', 'not_started')
);

ALTER TABLE lesson_progress DROP CONSTRAINT IF EXISTS lesson_progress_completion_percent_check;
ALTER TABLE lesson_progress ADD CONSTRAINT lesson_progress_completion_percent_check
  CHECK (completion_percent >= 0 AND completion_percent <= 100);

CREATE UNIQUE INDEX IF NOT EXISTS uq_lesson_progress_enrollment_lesson
  ON lesson_progress(enrollment_id, lesson_id) WHERE enrollment_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_lesson_progress_enrollment ON lesson_progress(enrollment_id);

-- Backfill enrollment_id for existing progress rows.
UPDATE lesson_progress lp
   SET enrollment_id = e.id
  FROM enrollments e
 WHERE lp.enrollment_id IS NULL
   AND e.user_id = lp.user_id
   AND e.course_id = lp.course_id;

CREATE TABLE IF NOT EXISTS learning_activity_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  enrollment_id UUID REFERENCES enrollments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_type VARCHAR(50) NOT NULL,
  entity_type VARCHAR(30) NOT NULL,
  entity_id UUID,
  metadata JSONB,
  ip_address INET,
  user_agent VARCHAR(500),
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS course_completions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
  completion_type VARCHAR(30) NOT NULL DEFAULT 'manual',
  final_score NUMERIC(5, 2),
  result VARCHAR(20) NOT NULL DEFAULT 'passed'
    CHECK (result IN ('passed', 'failed', 'incomplete')),
  certified BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (enrollment_id)
);


-- ###########################################################################
-- MODULE 05 — Assessment & Examination Management
-- ###########################################################################

ALTER TABLE assessments ADD COLUMN IF NOT EXISTS module_id UUID REFERENCES course_modules(id) ON DELETE SET NULL;
ALTER TABLE assessments ADD COLUMN IF NOT EXISTS assessment_type VARCHAR(20) NOT NULL DEFAULT 'quiz';
ALTER TABLE assessments ADD COLUMN IF NOT EXISTS time_limit_sec INTEGER;
ALTER TABLE assessments ADD COLUMN IF NOT EXISTS total_marks NUMERIC(6, 2) NOT NULL DEFAULT 0.00;
ALTER TABLE assessments ADD COLUMN IF NOT EXISTS passing_marks NUMERIC(6, 2);
ALTER TABLE assessments ADD COLUMN IF NOT EXISTS attempts_allowed INTEGER NOT NULL DEFAULT 1;
ALTER TABLE assessments ADD COLUMN IF NOT EXISTS is_shuffle BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE assessments ADD COLUMN IF NOT EXISTS is_auto_grade BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE assessment_questions ADD COLUMN IF NOT EXISTS marks NUMERIC(6, 2) NOT NULL DEFAULT 1.00;
ALTER TABLE assessment_questions ADD COLUMN IF NOT EXISTS is_required BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE assessment_questions ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE assessment_questions DROP CONSTRAINT IF EXISTS assessment_questions_question_type_check;
ALTER TABLE assessment_questions ADD CONSTRAINT assessment_questions_question_type_check CHECK (
  question_type IN ('MCQ', 'TRUE_FALSE', 'MULTIPLE_CHOICE', 'MULTIPLE_SELECT', 'SHORT_ANSWER', 'LONG_ANSWER', 'NUMERIC',
                    'mcq', 'multi_select', 'true_false', 'short_answer', 'long_answer', 'numeric')
);

CREATE TABLE IF NOT EXISTS question_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES assessment_questions(id) ON DELETE CASCADE,
  option_label VARCHAR(10) NOT NULL,
  option_text TEXT NOT NULL,
  is_correct BOOLEAN NOT NULL DEFAULT FALSE,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (question_id, position)
);

ALTER TABLE assessment_attempts ADD COLUMN IF NOT EXISTS enrollment_id UUID REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE assessment_attempts ADD COLUMN IF NOT EXISTS attempt_no INTEGER NOT NULL DEFAULT 1;
ALTER TABLE assessment_attempts ADD COLUMN IF NOT EXISTS time_taken_sec INTEGER;
ALTER TABLE assessment_attempts ADD COLUMN IF NOT EXISTS is_passed BOOLEAN;

ALTER TABLE assessment_attempts DROP CONSTRAINT IF EXISTS assessment_attempts_status_check;
ALTER TABLE assessment_attempts ADD CONSTRAINT assessment_attempts_status_check CHECK (
  status IN ('IN_PROGRESS', 'SUBMITTED', 'GRADED', 'AUTO_GRADED', 'PENDING_EVALUATION',
             'in_progress', 'submitted', 'graded')
);

UPDATE assessment_attempts aa
   SET enrollment_id = e.id
  FROM enrollments e
 WHERE aa.enrollment_id IS NULL
   AND e.user_id = aa.user_id
   AND e.course_id = (SELECT course_id FROM assessments a WHERE a.id = aa.assessment_id);

ALTER TABLE assessment_answers ADD COLUMN IF NOT EXISTS answer_text TEXT;
ALTER TABLE assessment_answers ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE TABLE IF NOT EXISTS assessment_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES assessment_attempts(id) ON DELETE CASCADE,
  total_marks NUMERIC(6, 2),
  obtained_marks NUMERIC(6, 2) NOT NULL,
  percentage NUMERIC(5, 2),
  grade VARCHAR(10),
  remarks TEXT,
  graded_by UUID REFERENCES users(id) ON DELETE SET NULL,
  graded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (attempt_id),
  CHECK (percentage IS NULL OR (percentage >= 0 AND percentage <= 100))
);
