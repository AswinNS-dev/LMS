-- ===========================================================================
-- TETRAVATE LMS — Supabase bootstrap
-- 00_extensions.sql — required PostgreSQL extensions
-- Safe to run repeatedly.
-- ===========================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- gen_random_uuid() comes from pgcrypto (also built in on PostgreSQL 13+).
-- No other extension is required by the application schema.

-- Supabase pre-creates anon / authenticated / service_role. A plain
-- PostgreSQL instance does not, so create them defensively: a role that
-- already exists, or one this connection may not create, is skipped and
-- the API keeps working as the table owner (which bypasses RLS).
DO $$
DECLARE
  role_name TEXT;
BEGIN
  FOREACH role_name IN ARRAY ARRAY['anon', 'authenticated', 'service_role']
  LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = role_name) THEN
      BEGIN
        EXECUTE format('CREATE ROLE %I NOLOGIN', role_name);
      EXCEPTION WHEN insufficient_privilege OR duplicate_object OR reserved_name THEN
        RAISE NOTICE 'Role % was not created (insufficient privilege).', role_name;
      END;
    END IF;
  END LOOP;
END $$;

