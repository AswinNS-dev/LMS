-- ===========================================================================
-- TETRAVATE LMS — Supabase reference seed
-- Canonical RBAC catalogue, plan catalogue, feature flags and the projections
-- that backfill the design tables from existing application rows.
-- Idempotent: safe to run repeatedly and safe on an empty database.
-- ===========================================================================

-- Module 01: per-organization settings / branding defaults -------------------
INSERT INTO organization_settings (organization_id)
SELECT o.id FROM organizations o
WHERE NOT EXISTS (SELECT 1 FROM organization_settings s WHERE s.organization_id = o.id)
ON CONFLICT (organization_id) DO NOTHING;

INSERT INTO organization_branding (organization_id)
SELECT o.id FROM organizations o
WHERE NOT EXISTS (SELECT 1 FROM organization_branding b WHERE b.organization_id = o.id)
ON CONFLICT (organization_id) DO NOTHING;

INSERT INTO organization_domains (organization_id, domain, is_verified)
SELECT o.id, lower(o.domain), TRUE
  FROM organizations o
 WHERE o.domain IS NOT NULL
   AND btrim(o.domain) <> ''
ON CONFLICT (domain) DO NOTHING;

-- Module 02: system roles -----------------------------------------------------
INSERT INTO roles (organization_id, name, code, description, is_system, is_active) VALUES
  (NULL, 'Platform Administrator', 'PLATFORM_ADMIN', 'Full access to platform operations.', TRUE, TRUE),
  (NULL, 'Organization Admin',     'ORG_ADMIN',     'Manages a single organization.', TRUE, TRUE),
  (NULL, 'Instructor',             'INSTRUCTOR',    'Authors and delivers courses.', TRUE, TRUE),
  (NULL, 'Learner',                'LEARNER',       'Enrolled learner.', TRUE, TRUE)
ON CONFLICT DO NOTHING;

INSERT INTO roles (organization_id, name, code, description, is_system, is_active)
SELECT o.id, v.name, v.code, v.description, TRUE, TRUE
  FROM organizations o
  CROSS JOIN (VALUES
    ('Organization Admin', 'ORG_ADMIN', 'Manages this organization.'),
    ('Instructor', 'INSTRUCTOR', 'Authors and delivers courses.'),
    ('Learner', 'LEARNER', 'Enrolled learner.')
  ) AS v(name, code, description)
ON CONFLICT DO NOTHING;

-- Module 02: permission catalogue ---------------------------------------------
INSERT INTO permissions (resource, action, code, description, is_system) VALUES
  ('organization', 'create', 'organization.create', 'Create organizations', TRUE),
  ('organization', 'update', 'organization.update', 'Update organizations', TRUE),
  ('organization', 'delete', 'organization.delete', 'Delete organizations', TRUE),
  ('user', 'create', 'user.create', 'Create users', TRUE),
  ('user', 'update', 'user.update', 'Update users', TRUE),
  ('user', 'delete', 'user.delete', 'Remove users', TRUE),
  ('role', 'manage', 'role.manage', 'Manage roles and permissions', TRUE),
  ('course', 'create', 'course.create', 'Create courses', TRUE),
  ('course', 'update', 'course.update', 'Update courses', TRUE),
  ('course', 'publish', 'course.publish', 'Publish courses', TRUE),
  ('course', 'delete', 'course.delete', 'Archive or delete courses', TRUE),
  ('enrollment', 'create', 'enrollment.create', 'Enroll learners', TRUE),
  ('enrollment', 'read', 'enrollment.read', 'Read enrollments', TRUE),
  ('enrollment', 'delete', 'enrollment.delete', 'Remove enrollments', TRUE),
  ('assessment', 'create', 'assessment.create', 'Create assessments', TRUE),
  ('assessment', 'grade', 'assessment.grade', 'Grade assessments', TRUE),
  ('assessment', 'attempt', 'assessment.attempt', 'Attempt assessments', TRUE),
  ('progress', 'read', 'progress.read', 'Read learner progress', TRUE),
  ('ai', 'generate', 'ai.generate', 'Generate AI content', TRUE),
  ('ai', 'configure', 'ai.configure', 'Configure AI providers', TRUE),
  ('certificate', 'issue', 'certificate.issue', 'Issue certificates', TRUE),
  ('report', 'read', 'report.read', 'View reports and analytics', TRUE),
  ('billing', 'manage', 'billing.manage', 'Manage subscriptions and invoices', TRUE),
  ('platform', 'admin', 'platform.admin', 'Platform administration', TRUE)
ON CONFLICT (code) DO NOTHING;

-- Module 02: role -> permission mappings ---------------------------------------
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
  FROM roles r
  JOIN permissions p ON TRUE
 WHERE r.code = 'PLATFORM_ADMIN'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
  FROM roles r
  JOIN permissions p ON p.code IN (
    'organization.update', 'user.create', 'user.update', 'user.delete', 'role.manage',
    'course.create', 'course.update', 'course.publish', 'course.delete',
    'enrollment.create', 'enrollment.read', 'enrollment.delete',
    'assessment.create', 'assessment.grade', 'progress.read',
    'report.read', 'billing.manage', 'certificate.issue'
  )
 WHERE r.code = 'ORG_ADMIN'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
  FROM roles r
  JOIN permissions p ON p.code IN (
    'course.create', 'course.update', 'course.publish',
    'enrollment.read', 'assessment.create', 'assessment.grade',
    'progress.read', 'ai.generate', 'report.read'
  )
 WHERE r.code = 'INSTRUCTOR'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
  FROM roles r
  JOIN permissions p ON p.code IN ('enrollment.read', 'assessment.attempt', 'progress.read')
 WHERE r.code = 'LEARNER'
ON CONFLICT DO NOTHING;

-- Module 02: assign each existing membership its application role -------------
INSERT INTO membership_roles (membership_id, role_id, assigned_at, is_active)
SELECT m.id, r.id, COALESCE(m.joined_at, NOW()), TRUE
  FROM organization_memberships m
  JOIN users u ON u.id = m.user_id
  JOIN roles r ON r.organization_id IS NULL AND r.code = u.role
ON CONFLICT (membership_id, role_id) DO NOTHING;

-- Module 03: baseline course version + instructor projection -------------------
INSERT INTO course_versions (course_id, version_no, title, is_published, published_at, created_by, created_at)
SELECT c.id,
       1,
       c.title,
       (c.status = 'PUBLISHED'),
       CASE WHEN c.status = 'PUBLISHED' THEN COALESCE(c.updated_at, NOW()) END,
       c.created_by,
       COALESCE(c.created_at, NOW())
  FROM courses c
 WHERE NOT EXISTS (
   SELECT 1 FROM course_versions v WHERE v.course_id = c.id AND v.version_no = 1
 )
ON CONFLICT DO NOTHING;

INSERT INTO course_instructors (course_id, membership_id, role)
SELECT c.id, m.id, 'owner'
  FROM courses c
  JOIN organization_memberships m
    ON m.organization_id = c.organization_id
   AND m.user_id = c.instructor_id
ON CONFLICT (course_id, membership_id, role) DO NOTHING;

-- Module 08: subscription plan catalogue ---------------------------------------
INSERT INTO subscription_plans
  (name, slug, code, description, price, currency, billing_cycle, max_users, max_courses,
   storage_limit_gb, ai_quota_tokens, features, status, is_active)
VALUES
  ('Starter', 'starter', 'STARTER', 'For small teams getting started.', 0.00, 'INR', 'MONTHLY', 50, 10, 10, 100000,
   '["core_lms", "basic_reports"]'::jsonb, 'ACTIVE', TRUE),
  ('Professional', 'professional', 'PROFESSIONAL', 'Growing organizations with AI enabled.', 9999.00, 'INR', 'MONTHLY', 500, 100, 100, 1000000,
   '["core_lms", "ai_assistant", "advanced_analytics", "certificates"]'::jsonb, 'ACTIVE', TRUE),
  ('Enterprise', 'enterprise', 'ENTERPRISE', 'Unlimited scale with priority support.', 49999.00, 'INR', 'YEARLY', 10000, 1000, 1024, 10000000,
   '["core_lms", "ai_assistant", "advanced_analytics", "certificates", "sso", "priority_support"]'::jsonb, 'ACTIVE', TRUE)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO plan_features (plan_id, feature_name, feature_type, default_value, is_included)
SELECT p.id, v.feature_name, v.feature_type, v.default_value, v.is_included
  FROM subscription_plans p
  JOIN (VALUES
    ('core_lms', 'boolean', 'true', TRUE),
    ('ai_assistant', 'boolean', NULL, FALSE),
    ('advanced_analytics', 'boolean', NULL, FALSE),
    ('certificates', 'boolean', 'true', TRUE),
    ('sso', 'boolean', NULL, FALSE),
    ('priority_support', 'boolean', NULL, FALSE)
  ) AS v(feature_name, feature_type, default_value, is_included) ON TRUE
 WHERE p.slug = 'starter'
ON CONFLICT (plan_id, feature_name) DO NOTHING;

INSERT INTO plan_features (plan_id, feature_name, feature_type, default_value, is_included)
SELECT p.id, v.feature_name, v.feature_type, v.default_value, v.is_included
  FROM subscription_plans p
  JOIN (VALUES
    ('core_lms', 'boolean', 'true', TRUE),
    ('ai_assistant', 'boolean', 'true', TRUE),
    ('advanced_analytics', 'boolean', 'true', TRUE),
    ('certificates', 'boolean', 'true', TRUE),
    ('sso', 'boolean', NULL, FALSE),
    ('priority_support', 'boolean', NULL, FALSE)
  ) AS v(feature_name, feature_type, default_value, is_included) ON TRUE
 WHERE p.slug = 'professional'
ON CONFLICT (plan_id, feature_name) DO NOTHING;

INSERT INTO plan_features (plan_id, feature_name, feature_type, default_value, is_included)
SELECT p.id, v.feature_name, v.feature_type, v.default_value, v.is_included
  FROM subscription_plans p
  JOIN (VALUES
    ('core_lms', 'boolean', 'true', TRUE),
    ('ai_assistant', 'boolean', 'true', TRUE),
    ('advanced_analytics', 'boolean', 'true', TRUE),
    ('certificates', 'boolean', 'true', TRUE),
    ('sso', 'boolean', 'true', TRUE),
    ('priority_support', 'boolean', 'true', TRUE)
  ) AS v(feature_name, feature_type, default_value, is_included) ON TRUE
 WHERE p.slug = 'enterprise'
ON CONFLICT (plan_id, feature_name) DO NOTHING;

-- Module 09: platform feature flags --------------------------------------------
INSERT INTO feature_flags (organization_id, feature_key, is_enabled, rollout_percentage)
SELECT NULL, v.feature_key, v.is_enabled, 100
  FROM (VALUES
    ('ai_assistant', TRUE),
    ('certificates', TRUE),
    ('advanced_analytics', TRUE),
    ('messaging', TRUE),
    ('billing', TRUE)
  ) AS v(feature_key, is_enabled)
ON CONFLICT DO NOTHING;

-- Module 07: default certificate template per organization ---------------------
INSERT INTO certificate_templates (organization_id, name, description, template_type, is_default, is_active)
SELECT o.id, 'Default Course Certificate', 'Issued automatically on course completion.', 'course', TRUE, TRUE
  FROM organizations o
ON CONFLICT (organization_id, name) DO NOTHING;

-- Module 06: AI provider catalogue (inactive until keys are configured) --------
INSERT INTO ai_providers (name, code, type, base_url, is_active) VALUES
  ('OpenAI', 'openai', 'llm', 'https://api.openai.com/v1', FALSE),
  ('Google Gemini', 'gemini', 'llm', 'https://generativelanguage.googleapis.com/v1beta', FALSE)
ON CONFLICT (code) DO NOTHING;

INSERT INTO ai_models (provider_id, model_name, model_version, capabilities, max_tokens, is_active)
SELECT p.id, v.model_name, v.model_version, v.capabilities::jsonb, v.max_tokens, FALSE
  FROM ai_providers p
  JOIN (VALUES
    ('openai', 'gpt-4o-mini', '2024-07', '["generation","summary","quiz"]', 128000),
    ('gemini', 'gemini-1.5-flash', '001', '["generation","summary"]', 1000000)
  ) AS v(provider_code, model_name, model_version, capabilities, max_tokens)
    ON v.provider_code = p.code
ON CONFLICT DO NOTHING;
