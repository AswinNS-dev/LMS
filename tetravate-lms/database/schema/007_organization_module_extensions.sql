-- TETRAVATE LMS V1.0 - Organization Module Extensions
-- Incremental migration: run after 001–006. Do not modify 001–006.

-- 1. Account activation flag on users (defaults to TRUE for existing accounts)
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

CREATE INDEX IF NOT EXISTS idx_users_org_role_active
  ON users(organization_id, role, is_active);

-- 2. Organization contact & white-label branding preset
ALTER TABLE organizations
  ADD COLUMN IF NOT EXISTS contact_email VARCHAR(255);

ALTER TABLE organizations
  ADD COLUMN IF NOT EXISTS brand_theme VARCHAR(50) NOT NULL DEFAULT 'default';

-- 3. Non-destructive enrollment removal status (preserves historical submissions, attempts, and attendance)
ALTER TABLE enrollments
  ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
    CHECK (status IN ('ACTIVE', 'REMOVED'));

ALTER TABLE enrollments
  ADD COLUMN IF NOT EXISTS removed_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_enrollments_org_status
  ON enrollments(organization_id, status);
