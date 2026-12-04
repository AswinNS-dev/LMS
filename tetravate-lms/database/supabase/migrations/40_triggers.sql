-- ===========================================================================
-- TETRAVATE LMS — Supabase triggers
-- 1) updated_at maintenance on every table that has the column
-- 2) certificate issuance defaults (issue_no, verification_code, enrollment)
-- 3) lesson_progress enrollment linkage for design-aligned progress reporting
-- 4) course_instructors projection kept in sync with courses.instructor_id
-- Idempotent.
-- ===========================================================================

CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT c.relname AS table_name
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      JOIN pg_attribute a ON a.attrelid = c.oid
     WHERE n.nspname = 'public'
       AND c.relkind = 'r'
       AND a.attname = 'updated_at'
       AND a.attnum > 0
       AND NOT a.attisdropped
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_trigger t
       WHERE t.tgrelid = format('public.%I', r.table_name)::regclass
         AND t.tgname = 'trg_' || r.table_name || '_updated_at'
    ) THEN
      EXECUTE format(
        'CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION set_updated_at()',
        'trg_' || r.table_name || '_updated_at',
        r.table_name
      );
    END IF;
  END LOOP;
END $$;

-- Certificate issuance defaults -------------------------------------------------
CREATE OR REPLACE FUNCTION fill_certificate_issuance() RETURNS TRIGGER AS $$
BEGIN
  IF NEW.issue_no IS NULL THEN
    NEW.issue_no := NEW.certificate_number;
  END IF;

  IF NEW.verification_code IS NULL THEN
    NEW.verification_code := COALESCE(
      NEW.certificate_number,
      upper(substr(replace(NEW.id::text, '-', ''), 1, 12))
    );
  END IF;

  IF NEW.enrollment_id IS NULL THEN
    SELECT e.id INTO NEW.enrollment_id
      FROM enrollments e
     WHERE e.user_id = NEW.user_id
       AND e.course_id = NEW.course_id
     LIMIT 1;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_certificates_fill_issuance ON certificates;
CREATE TRIGGER trg_certificates_fill_issuance
  BEFORE INSERT ON certificates
  FOR EACH ROW EXECUTE FUNCTION fill_certificate_issuance();

-- Lesson progress enrollment linkage --------------------------------------------
CREATE OR REPLACE FUNCTION fill_lesson_progress_enrollment() RETURNS TRIGGER AS $$
BEGIN
  IF NEW.enrollment_id IS NULL AND NEW.user_id IS NOT NULL AND NEW.course_id IS NOT NULL THEN
    SELECT e.id INTO NEW.enrollment_id
      FROM enrollments e
     WHERE e.user_id = NEW.user_id
       AND e.course_id = NEW.course_id
     LIMIT 1;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_lesson_progress_enrollment ON lesson_progress;
CREATE TRIGGER trg_lesson_progress_enrollment
  BEFORE INSERT ON lesson_progress
  FOR EACH ROW EXECUTE FUNCTION fill_lesson_progress_enrollment();

-- Course instructor projection --------------------------------------------------
CREATE OR REPLACE FUNCTION sync_course_instructor() RETURNS TRIGGER AS $$
DECLARE
  membership UUID;
BEGIN
  IF NEW.instructor_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT m.id INTO membership
    FROM organization_memberships m
   WHERE m.organization_id = NEW.organization_id
     AND m.user_id = NEW.instructor_id
   LIMIT 1;

  IF membership IS NULL THEN
    RETURN NEW;
  END IF;

  INSERT INTO course_instructors (course_id, membership_id, role)
  VALUES (NEW.id, membership, 'owner')
  ON CONFLICT (course_id, membership_id, role) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_courses_instructor_sync ON courses;
CREATE TRIGGER trg_courses_instructor_sync
  AFTER INSERT OR UPDATE OF instructor_id ON courses
  FOR EACH ROW EXECUTE FUNCTION sync_course_instructor();
