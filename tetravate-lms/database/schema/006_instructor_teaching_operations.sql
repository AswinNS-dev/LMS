-- TETRAVATE LMS V1.0 - Phase 7: Instructor Teaching Operations (Schedule, Attendance, Announcements)
-- Incremental migration: run after 001–005. Do not modify 001–005.

-- 1. Class Sessions
CREATE TABLE IF NOT EXISTS class_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  instructor_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  title VARCHAR(255) NOT NULL,
  description TEXT DEFAULT '',
  instructions TEXT DEFAULT '',
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  class_type VARCHAR(20) NOT NULL DEFAULT 'ONLINE'
    CHECK (class_type IN ('ONLINE', 'OFFLINE')),
  location VARCHAR(255) DEFAULT '',
  meeting_url TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED'
    CHECK (status IN ('SCHEDULED', 'COMPLETED', 'CANCELLED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_time > start_time),
  UNIQUE (id, course_id, organization_id)
);

CREATE INDEX IF NOT EXISTS idx_class_sessions_org_id ON class_sessions(organization_id);
CREATE INDEX IF NOT EXISTS idx_class_sessions_course_id ON class_sessions(course_id);
CREATE INDEX IF NOT EXISTS idx_class_sessions_instructor_id ON class_sessions(instructor_id);
CREATE INDEX IF NOT EXISTS idx_class_sessions_start_time ON class_sessions(start_time);

CREATE OR REPLACE FUNCTION enforce_teaching_course_org()
RETURNS TRIGGER AS $$
DECLARE
  parent_org UUID;
BEGIN
  SELECT organization_id INTO parent_org FROM courses WHERE id = NEW.course_id;
  IF parent_org IS NULL OR parent_org <> NEW.organization_id THEN
    RAISE EXCEPTION 'organization_id (%) must match parent courses.organization_id (%)',
      NEW.organization_id, parent_org;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_class_sessions_org_check ON class_sessions;
CREATE TRIGGER trg_class_sessions_org_check
  BEFORE INSERT OR UPDATE OF course_id, organization_id ON class_sessions
  FOR EACH ROW EXECUTE FUNCTION enforce_teaching_course_org();

-- 2. Attendance Records (one record per learner per session; history preserved via ON DELETE RESTRICT)
CREATE TABLE IF NOT EXISTS attendance_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  course_id UUID NOT NULL,
  class_session_id UUID NOT NULL,
  learner_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  enrollment_id UUID NOT NULL REFERENCES enrollments(id) ON DELETE RESTRICT,
  status VARCHAR(20) NOT NULL
    CHECK (status IN ('PRESENT', 'ABSENT', 'LATE', 'EXCUSED')),
  remarks TEXT DEFAULT '',
  marked_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  marked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (class_session_id, course_id, organization_id)
    REFERENCES class_sessions(id, course_id, organization_id) ON DELETE RESTRICT,
  UNIQUE (class_session_id, learner_id)
);

CREATE INDEX IF NOT EXISTS idx_attendance_org_id ON attendance_records(organization_id);
CREATE INDEX IF NOT EXISTS idx_attendance_course_id ON attendance_records(course_id);
CREATE INDEX IF NOT EXISTS idx_attendance_session_id ON attendance_records(class_session_id);
CREATE INDEX IF NOT EXISTS idx_attendance_learner_id ON attendance_records(learner_id);

CREATE OR REPLACE FUNCTION enforce_attendance_enrollment()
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
    RAISE EXCEPTION 'attendance_records.enrollment_id (%) does not match learner/course/organization',
      NEW.enrollment_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_attendance_enrollment_check ON attendance_records;
CREATE TRIGGER trg_attendance_enrollment_check
  BEFORE INSERT OR UPDATE OF enrollment_id, learner_id, course_id, organization_id ON attendance_records
  FOR EACH ROW EXECUTE FUNCTION enforce_attendance_enrollment();

-- 3. Announcements (course-scoped; history preserved via ARCHIVED status)
CREATE TABLE IF NOT EXISTS announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  instructor_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL'
    CHECK (priority IN ('NORMAL', 'IMPORTANT', 'URGENT')),
  status VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (id, course_id, organization_id)
);

CREATE INDEX IF NOT EXISTS idx_announcements_org_id ON announcements(organization_id);
CREATE INDEX IF NOT EXISTS idx_announcements_course_id ON announcements(course_id);
CREATE INDEX IF NOT EXISTS idx_announcements_status ON announcements(status);

DROP TRIGGER IF EXISTS trg_announcements_org_check ON announcements;
CREATE TRIGGER trg_announcements_org_check
  BEFORE INSERT OR UPDATE OF course_id, organization_id ON announcements
  FOR EACH ROW EXECUTE FUNCTION enforce_teaching_course_org();
