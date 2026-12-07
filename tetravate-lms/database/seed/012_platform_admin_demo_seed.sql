-- TETRAVATE LMS - Platform Admin Synthetic Demo Data (PostgreSQL / Supabase)
-- Idempotent seed: uses deterministic UUIDs (d0000000-...) and ON CONFLICT DO NOTHING.
-- Safe to run repeatedly; never overwrites or deletes existing production records.
-- To remove demo records only: DELETE FROM organizations WHERE org_code LIKE 'DEMO-ORG-%';

-- 1. Subscription Plans (Free, Basic, Professional, Enterprise)
INSERT INTO subscription_plans (id, name, slug, description, price, billing_cycle, max_users, max_courses, storage_limit_gb, features, status)
VALUES
  ('d1000000-0000-0000-0000-000000000001', 'Free', 'free', 'Starter sandbox for small pilot teams evaluating TETRAVATE LMS.', 0.00, 'MONTHLY', 25, 5, 5, '["Core Course Player","Basic Analytics","Community Support"]'::jsonb, 'ACTIVE'),
  ('d1000000-0000-0000-0000-000000000002', 'Basic', 'basic', 'Essential LMS capabilities for growing academies and training teams.', 99.00, 'MONTHLY', 100, 25, 50, '["Custom Branding","Course Analytics","Email Support","CSV Exports"]'::jsonb, 'ACTIVE'),
  ('d1000000-0000-0000-0000-000000000003', 'Professional', 'professional', 'Scalable multi-instructor workflows, assessments, and automated reporting.', 299.00, 'MONTHLY', 500, 150, 250, '["Custom Branding","Advanced Analytics","SSO Ready","Priority Support","API Access"]'::jsonb, 'ACTIVE'),
  ('d1000000-0000-0000-0000-000000000004', 'Enterprise', 'enterprise', 'Dedicated enterprise tenant controls, unlimited scale, and SLA-backed support.', 899.00, 'MONTHLY', 5000, 1000, 2000, '["White-Label Domain","SAML SSO","Dedicated Account Manager","Audit Trail API","99.99% SLA"]'::jsonb, 'ACTIVE')
ON CONFLICT (slug) DO NOTHING;
