-- TETRAVATE LMS V1.0 - Phase 3: Instructor Course Content Schema
-- Incremental migration: run after 001_initial_schema.sql and 002_seed_data.sql
-- Do not modify 001 or 002.

-- 1. Course Modules
CREATE TABLE IF NOT EXISTS course_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (id, course_id, organization_id)
);

-- Keep compatible when 003_learner_module.sql was applied earlier
ALTER TABLE course_modules ADD COLUMN IF NOT EXISTS position INTEGER NOT NULL DEFAULT 1;
ALTER TABLE course_modules ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE course_modules ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT FALSE;
CREATE UNIQUE INDEX IF NOT EXISTS uq_course_modules_composite ON course_modules(id, course_id, organization_id);

CREATE INDEX IF NOT EXISTS idx_course_modules_course_id ON course_modules(course_id);
CREATE INDEX IF NOT EXISTS idx_course_modules_org_id ON course_modules(organization_id);
CREATE INDEX IF NOT EXISTS idx_course_modules_sort ON course_modules(course_id, sort_order);

-- Enforce that course_modules.organization_id always matches parent courses.organization_id
-- without altering the shared courses table in 001_initial_schema.sql.
CREATE OR REPLACE FUNCTION enforce_course_module_org()
RETURNS TRIGGER AS $$
DECLARE
  parent_org UUID;
BEGIN
  SELECT organization_id INTO parent_org FROM courses WHERE id = NEW.course_id;
  IF parent_org IS NULL OR parent_org <> NEW.organization_id THEN
    RAISE EXCEPTION 'course_modules.organization_id (%) must match parent courses.organization_id (%)',
      NEW.organization_id, parent_org;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_course_modules_org_check ON course_modules;
CREATE TRIGGER trg_course_modules_org_check
  BEFORE INSERT OR UPDATE OF course_id, organization_id ON course_modules
  FOR EACH ROW EXECUTE FUNCTION enforce_course_module_org();

-- 2. Course Lessons (composite FK guarantees lesson belongs to same course & org as module)
CREATE TABLE IF NOT EXISTS course_lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id UUID NOT NULL,
  course_id UUID NOT NULL,
  organization_id UUID NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (module_id, course_id, organization_id)
    REFERENCES course_modules(id, course_id, organization_id) ON DELETE CASCADE,
  UNIQUE (id, course_id, organization_id)
);

CREATE INDEX IF NOT EXISTS idx_course_lessons_module_id ON course_lessons(module_id);
CREATE INDEX IF NOT EXISTS idx_course_lessons_course_id ON course_lessons(course_id);
CREATE INDEX IF NOT EXISTS idx_course_lessons_org_id ON course_lessons(organization_id);
CREATE INDEX IF NOT EXISTS idx_course_lessons_sort ON course_lessons(module_id, sort_order);

-- 3. Learning Resources (composite FK guarantees resource belongs to same course & org as lesson)
CREATE TABLE IF NOT EXISTS learning_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID NOT NULL,
  course_id UUID NOT NULL,
  organization_id UUID NOT NULL,
  title VARCHAR(255) NOT NULL,
  resource_type VARCHAR(30) NOT NULL
    CHECK (resource_type IN ('PDF', 'PRESENTATION', 'VIDEO', 'EXTERNAL_URL', 'DOWNLOADABLE')),
  resource_url TEXT,
  storage_key TEXT,
  file_name VARCHAR(255),
  mime_type VARCHAR(120),
  file_size BIGINT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (lesson_id, course_id, organization_id)
    REFERENCES course_lessons(id, course_id, organization_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_learning_resources_lesson_id ON learning_resources(lesson_id);
CREATE INDEX IF NOT EXISTS idx_learning_resources_course_id ON learning_resources(course_id);
CREATE INDEX IF NOT EXISTS idx_learning_resources_org_id ON learning_resources(organization_id);
CREATE INDEX IF NOT EXISTS idx_learning_resources_sort ON learning_resources(lesson_id, sort_order);
