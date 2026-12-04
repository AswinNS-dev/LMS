-- ===========================================================================
-- TETRAVATE LMS — Supabase design compatibility views
-- The design names four tables whose storage already exists under the
-- application's original table names. These views expose the design contract
-- (names + columns) without duplicating data or breaking the API, which keeps
-- writing to the base tables. They are read-only by design.
-- ===========================================================================

DROP VIEW IF EXISTS public.certificate_issuances;
CREATE VIEW public.certificate_issuances WITH (security_invoker = true) AS
SELECT c.id                         AS id,
       c.id                         AS certificate_id,
       c.enrollment_id              AS enrollment_id,
       c.user_id                    AS user_id,
       c.course_id                  AS course_id,
       COALESCE(c.issue_no, c.certificate_number) AS issue_no,
       c.issued_at                  AS issued_at,
       c.expiry_date                AS expiry_date,
       COALESCE(c.verification_code, c.certificate_number) AS verification_code,
       c.status                     AS status,
       c.issued_at                  AS created_at
  FROM public.certificates c;

DROP VIEW IF EXISTS public.attempt_answers;
CREATE VIEW public.attempt_answers WITH (security_invoker = true) AS
SELECT a.id                    AS id,
       a.attempt_id            AS attempt_id,
       a.question_id           AS question_id,
       NULL::uuid              AS selected_option_id,
       a.answer_text           AS answer_text,
       a.is_correct            AS is_correct,
       a.points_awarded        AS marks_obtained,
       a.created_at            AS created_at
  FROM public.assessment_answers a;

DROP VIEW IF EXISTS public.organization_subscriptions;
CREATE VIEW public.organization_subscriptions WITH (security_invoker = true) AS
SELECT s.id              AS id,
       s.organization_id AS organization_id,
       s.plan_id         AS plan_id,
       s.status          AS status,
       s.start_date      AS starts_at,
       s.expiry_date     AS ends_at,
       NULL::timestamptz AS trial_ends_at,
       s.auto_renew      AS auto_renew,
       0                 AS renew_count,
       s.created_at      AS created_at,
       s.updated_at      AS updated_at
  FROM public.subscriptions s;

DROP VIEW IF EXISTS public.platform_administrators;
CREATE VIEW public.platform_administrators WITH (security_invoker = true) AS
SELECT u.id            AS id,
       u.id            AS user_id,
       'super_admin'::varchar(30) AS role,
       COALESCE(u.is_active, TRUE) AS is_active,
       u.created_at    AS created_at,
       u.updated_at    AS updated_at
  FROM public.users u
 WHERE u.role = 'PLATFORM_ADMIN';

-- Design module 03 exposes 'learning_materials' while the instructor UI also
-- uses 'learning_resources'. Both are real tables; the view below unifies
-- lesson resources authored through the instructor module so reporting can
-- read a single catalog.

-- Granted only when the Supabase role exists and the view was created.
DO $$
DECLARE
  relation_name TEXT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    RETURN;
  END IF;

  FOREACH relation_name IN ARRAY ARRAY[
    'certificate_issuances', 'attempt_answers',
    'organization_subscriptions', 'platform_administrators'
  ]
  LOOP
    IF EXISTS (
      SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = 'public' AND c.relname = relation_name
    ) THEN
      EXECUTE format('GRANT SELECT ON public.%I TO service_role', relation_name);
    END IF;
  END LOOP;
END $$;

