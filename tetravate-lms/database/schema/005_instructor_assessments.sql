-- TETRAVATE LMS V1.0 - Phase 6: Instructor Quizzes, Question Bank, Attempts & Evaluations
-- Incremental migration: run after 001–004. Do not modify 001–004.

-- 1. Quizzes
CREATE TABLE IF NOT EXISTS quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  title VARCHAR(255) NOT NULL,
  description TEXT DEFAULT '',
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  passing_percentage NUMERIC(5, 2) NOT NULL DEFAULT 50.00
    CHECK (passing_percentage >= 0 AND passing_percentage <= 100),
  max_attempts INTEGER NOT NULL DEFAULT 1 CHECK (max_attempts >= 1),
  available_from TIMESTAMPTZ,
  available_until TIMESTAMPTZ,
  total_marks NUMERIC(7, 2) NOT NULL DEFAULT 0 CHECK (total_marks >= 0),
  status VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (id, course_id, organization_id),
  CHECK (available_until IS NULL OR available_from IS NULL OR available_until > available_from)
);

CREATE INDEX IF NOT EXISTS idx_quizzes_course_id ON quizzes(course_id);
CREATE INDEX IF NOT EXISTS idx_quizzes_org_id ON quizzes(organization_id);
CREATE INDEX IF NOT EXISTS idx_quizzes_status ON quizzes(status);

CREATE OR REPLACE FUNCTION enforce_quiz_course_org()
RETURNS TRIGGER AS $$
DECLARE
  parent_org UUID;
BEGIN
  SELECT organization_id INTO parent_org FROM courses WHERE id = NEW.course_id;
  IF parent_org IS NULL OR parent_org <> NEW.organization_id THEN
    RAISE EXCEPTION 'quizzes.organization_id (%) must match parent courses.organization_id (%)',
      NEW.organization_id, parent_org;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_quizzes_org_check ON quizzes;
CREATE TRIGGER trg_quizzes_org_check
  BEFORE INSERT OR UPDATE OF course_id, organization_id ON quizzes
  FOR EACH ROW EXECUTE FUNCTION enforce_quiz_course_org();

-- 2. Reusable Question Bank (course & organization scoped)
CREATE TABLE IF NOT EXISTS question_bank (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  topic VARCHAR(120) DEFAULT '',
  question_type VARCHAR(30) NOT NULL
    CHECK (question_type IN ('MULTIPLE_CHOICE', 'MULTIPLE_SELECT', 'TRUE_FALSE', 'DESCRIPTIVE')),
  question_text TEXT NOT NULL,
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  correct_answers JSONB NOT NULL DEFAULT '[]'::jsonb,
  expected_answer TEXT DEFAULT '',
  explanation TEXT DEFAULT '',
  marks NUMERIC(7, 2) NOT NULL CHECK (marks > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_question_bank_course_id ON question_bank(course_id);
CREATE INDEX IF NOT EXISTS idx_question_bank_org_id ON question_bank(organization_id);
CREATE INDEX IF NOT EXISTS idx_question_bank_type ON question_bank(question_type);

DROP TRIGGER IF EXISTS trg_qbank_org_check ON question_bank;
CREATE TRIGGER trg_qbank_org_check
  BEFORE INSERT OR UPDATE OF course_id, organization_id ON question_bank
  FOR EACH ROW EXECUTE FUNCTION enforce_quiz_course_org();

-- 3. Quiz Questions (snapshot copy preserves historical correctness if question_bank is edited)
CREATE TABLE IF NOT EXISTS quiz_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL,
  course_id UUID NOT NULL,
  organization_id UUID NOT NULL,
  bank_question_id UUID REFERENCES question_bank(id) ON DELETE SET NULL,
  question_type VARCHAR(30) NOT NULL
    CHECK (question_type IN ('MULTIPLE_CHOICE', 'MULTIPLE_SELECT', 'TRUE_FALSE', 'DESCRIPTIVE')),
  question_text TEXT NOT NULL,
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  correct_answers JSONB NOT NULL DEFAULT '[]'::jsonb,
  expected_answer TEXT DEFAULT '',
  explanation TEXT DEFAULT '',
  marks NUMERIC(7, 2) NOT NULL CHECK (marks > 0),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (quiz_id, course_id, organization_id)
    REFERENCES quizzes(id, course_id, organization_id) ON DELETE CASCADE,
  UNIQUE (id, quiz_id, course_id, organization_id)
);

CREATE INDEX IF NOT EXISTS idx_quiz_questions_quiz_id ON quiz_questions(quiz_id);
CREATE INDEX IF NOT EXISTS idx_quiz_questions_sort ON quiz_questions(quiz_id, sort_order);

-- 4. Quiz Attempts
CREATE TABLE IF NOT EXISTS quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL,
  course_id UUID NOT NULL,
  organization_id UUID NOT NULL,
  learner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  enrollment_id UUID NOT NULL REFERENCES enrollments(id) ON DELETE RESTRICT,
  attempt_number INTEGER NOT NULL DEFAULT 1 CHECK (attempt_number >= 1),
  status VARCHAR(30) NOT NULL DEFAULT 'IN_PROGRESS'
    CHECK (status IN ('IN_PROGRESS', 'SUBMITTED', 'AUTO_GRADED', 'PENDING_EVALUATION', 'GRADED', 'TIMED_OUT')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  submitted_at TIMESTAMPTZ,
  auto_marks NUMERIC(7, 2) NOT NULL DEFAULT 0 CHECK (auto_marks >= 0),
  manual_marks NUMERIC(7, 2) NOT NULL DEFAULT 0 CHECK (manual_marks >= 0),
  final_marks NUMERIC(7, 2) NOT NULL DEFAULT 0 CHECK (final_marks >= 0),
  result_published BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (quiz_id, course_id, organization_id)
    REFERENCES quizzes(id, course_id, organization_id) ON DELETE CASCADE,
  UNIQUE (id, quiz_id, course_id, organization_id),
  UNIQUE (quiz_id, learner_id, attempt_number)
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_quiz_id ON quiz_attempts(quiz_id);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_learner_id ON quiz_attempts(learner_id);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_org_id ON quiz_attempts(organization_id);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_status ON quiz_attempts(status);

CREATE OR REPLACE FUNCTION enforce_quiz_attempt_enrollment()
RETURNS TRIGGER AS $$
DECLARE
  enr_user UUID;
  enr_course UUID;
  enr_org UUID;
BEGIN
  SELECT user_id, course_id, organization_id
  INTO enr_user, enr_course, enr_org
  FROM enrollments
  WHERE id = NEW.enrollment_id;

  IF enr_user IS NULL
     OR enr_user <> NEW.learner_id
     OR enr_course <> NEW.course_id
     OR enr_org <> NEW.organization_id THEN
    RAISE EXCEPTION 'quiz_attempts.enrollment_id (%) does not match learner/course/organization',
      NEW.enrollment_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_quiz_attempts_enrollment_check ON quiz_attempts;
CREATE TRIGGER trg_quiz_attempts_enrollment_check
  BEFORE INSERT OR UPDATE OF enrollment_id, learner_id, course_id, organization_id ON quiz_attempts
  FOR EACH ROW EXECUTE FUNCTION enforce_quiz_attempt_enrollment();

-- 5. Quiz Responses
CREATE TABLE IF NOT EXISTS quiz_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL,
  quiz_id UUID NOT NULL,
  course_id UUID NOT NULL,
  organization_id UUID NOT NULL,
  question_id UUID NOT NULL,
  selected_answers JSONB NOT NULL DEFAULT '[]'::jsonb,
  descriptive_answer TEXT DEFAULT '',
  is_correct BOOLEAN,
  marks_awarded NUMERIC(7, 2) NOT NULL DEFAULT 0 CHECK (marks_awarded >= 0),
  feedback TEXT DEFAULT '',
  requires_manual_grading BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (attempt_id, quiz_id, course_id, organization_id)
    REFERENCES quiz_attempts(id, quiz_id, course_id, organization_id) ON DELETE CASCADE,
  FOREIGN KEY (question_id, quiz_id, course_id, organization_id)
    REFERENCES quiz_questions(id, quiz_id, course_id, organization_id) ON DELETE RESTRICT,
  UNIQUE (attempt_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_quiz_responses_attempt_id ON quiz_responses(attempt_id);
CREATE INDEX IF NOT EXISTS idx_quiz_responses_question_id ON quiz_responses(question_id);

-- 6. Auditable Quiz Evaluations
CREATE TABLE IF NOT EXISTS quiz_evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL,
  quiz_id UUID NOT NULL,
  course_id UUID NOT NULL,
  organization_id UUID NOT NULL,
  evaluator_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  question_scores JSONB NOT NULL DEFAULT '[]'::jsonb,
  manual_marks NUMERIC(7, 2) NOT NULL CHECK (manual_marks >= 0),
  final_marks NUMERIC(7, 2) NOT NULL CHECK (final_marks >= 0),
  feedback TEXT DEFAULT '',
  action VARCHAR(30) NOT NULL DEFAULT 'GRADED'
    CHECK (action IN ('GRADED', 'RESULT_PUBLISHED')),
  is_latest BOOLEAN NOT NULL DEFAULT TRUE,
  evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (attempt_id, quiz_id, course_id, organization_id)
    REFERENCES quiz_attempts(id, quiz_id, course_id, organization_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_quiz_evaluations_attempt_id ON quiz_evaluations(attempt_id);
CREATE INDEX IF NOT EXISTS idx_quiz_evaluations_latest ON quiz_evaluations(attempt_id, is_latest);
