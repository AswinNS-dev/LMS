-- TETRAVATE LMS V1.0 - Phase 5: Instructor Assignments, Submissions & Auditable Evaluations
-- Incremental migration: run after 001_initial_schema.sql, 002_seed_data.sql, and 003_instructor_course_content.sql
-- Do not modify 001, 002, or 003.

-- 1. Assignments
CREATE TABLE IF NOT EXISTS assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  title VARCHAR(255) NOT NULL,
  description TEXT DEFAULT '',
  instructions TEXT DEFAULT '',
  max_marks NUMERIC(7, 2) NOT NULL CHECK (max_marks > 0),
  due_date TIMESTAMPTZ NOT NULL,
  attachment_url TEXT,
  attachment_name VARCHAR(255),
  status VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (id, course_id, organization_id)
);

CREATE INDEX IF NOT EXISTS idx_assignments_course_id ON assignments(course_id);
CREATE INDEX IF NOT EXISTS idx_assignments_org_id ON assignments(organization_id);
CREATE INDEX IF NOT EXISTS idx_assignments_due_date ON assignments(due_date);
CREATE INDEX IF NOT EXISTS idx_assignments_status ON assignments(status);

-- Enforce that assignments.organization_id matches parent courses.organization_id
CREATE OR REPLACE FUNCTION enforce_assignment_course_org()
RETURNS TRIGGER AS $$
DECLARE
  parent_org UUID;
BEGIN
  SELECT organization_id INTO parent_org FROM courses WHERE id = NEW.course_id;
  IF parent_org IS NULL OR parent_org <> NEW.organization_id THEN
    RAISE EXCEPTION 'assignments.organization_id (%) must match parent courses.organization_id (%)',
      NEW.organization_id, parent_org;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_assignments_org_check ON assignments;
CREATE TRIGGER trg_assignments_org_check
  BEFORE INSERT OR UPDATE OF course_id, organization_id ON assignments
  FOR EACH ROW EXECUTE FUNCTION enforce_assignment_course_org();

-- 2. Assignment Submissions
CREATE TABLE IF NOT EXISTS assignment_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id UUID NOT NULL,
  course_id UUID NOT NULL,
  organization_id UUID NOT NULL,
  learner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  enrollment_id UUID NOT NULL REFERENCES enrollments(id) ON DELETE RESTRICT,
  submission_text TEXT DEFAULT '',
  submission_url TEXT,
  file_name VARCHAR(255),
  attempt_number INTEGER NOT NULL DEFAULT 1 CHECK (attempt_number >= 1),
  status VARCHAR(30) NOT NULL DEFAULT 'SUBMITTED'
    CHECK (status IN ('SUBMITTED', 'LATE', 'UNDER_REVIEW', 'GRADED', 'RESUBMISSION_REQUESTED', 'RESUBMITTED')),
  is_late BOOLEAN NOT NULL DEFAULT FALSE,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  result_published BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (assignment_id, course_id, organization_id)
    REFERENCES assignments(id, course_id, organization_id) ON DELETE CASCADE,
  UNIQUE (id, assignment_id, course_id, organization_id),
  UNIQUE (assignment_id, learner_id, attempt_number)
);

CREATE INDEX IF NOT EXISTS idx_submissions_assignment_id ON assignment_submissions(assignment_id);
CREATE INDEX IF NOT EXISTS idx_submissions_course_id ON assignment_submissions(course_id);
CREATE INDEX IF NOT EXISTS idx_submissions_org_id ON assignment_submissions(organization_id);
CREATE INDEX IF NOT EXISTS idx_submissions_learner_id ON assignment_submissions(learner_id);
CREATE INDEX IF NOT EXISTS idx_submissions_status ON assignment_submissions(status);

-- Enforce that submission enrollment_id belongs to the same learner, course, and organization
CREATE OR REPLACE FUNCTION enforce_submission_enrollment_consistency()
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
    RAISE EXCEPTION 'assignment_submissions.enrollment_id (%) does not match learner/course/organization',
      NEW.enrollment_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_submissions_enrollment_check ON assignment_submissions;
CREATE TRIGGER trg_submissions_enrollment_check
  BEFORE INSERT OR UPDATE OF enrollment_id, learner_id, course_id, organization_id ON assignment_submissions
  FOR EACH ROW EXECUTE FUNCTION enforce_submission_enrollment_consistency();

-- 3. Auditable Assignment Evaluations (append-only history; marks is_latest on newest row)
CREATE TABLE IF NOT EXISTS assignment_evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL,
  assignment_id UUID NOT NULL,
  course_id UUID NOT NULL,
  organization_id UUID NOT NULL,
  evaluator_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  marks_awarded NUMERIC(7, 2) NOT NULL CHECK (marks_awarded >= 0),
  feedback TEXT DEFAULT '',
  action VARCHAR(30) NOT NULL DEFAULT 'GRADED'
    CHECK (action IN ('GRADED', 'RESUBMISSION_REQUESTED', 'RESULT_PUBLISHED')),
  is_latest BOOLEAN NOT NULL DEFAULT TRUE,
  evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (submission_id, assignment_id, course_id, organization_id)
    REFERENCES assignment_submissions(id, assignment_id, course_id, organization_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_evaluations_submission_id ON assignment_evaluations(submission_id);
CREATE INDEX IF NOT EXISTS idx_evaluations_org_id ON assignment_evaluations(organization_id);
CREATE INDEX IF NOT EXISTS idx_evaluations_latest ON assignment_evaluations(submission_id, is_latest);
