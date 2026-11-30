-- TETRAVATE LMS V1.0 - Platform Admin Seed Data
-- Run after 008_platform_admin_module.sql

-- Subscription Plans
INSERT INTO subscription_plans (id, name, slug, description, price, billing_cycle, max_users, max_courses, storage_limit_gb, features, status)
VALUES
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    'Starter',
    'starter',
    'Essential LMS capabilities for small training teams and boutique academies.',
    99.00,
    'MONTHLY',
    100,
    25,
    50,
    '["Custom Branding", "Course Analytics", "Email Support", "CSV Exports"]'::jsonb,
    'ACTIVE'
  ),
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2',
    'Growth',
    'growth',
    'Scalable multi-instructor workflows, assessments, and automated reporting.',
    299.00,
    'MONTHLY',
    500,
    150,
    250,
    '["Custom Branding", "Advanced Analytics", "SSO Ready", "Priority Support", "API Access"]'::jsonb,
    'ACTIVE'
  ),
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3',
    'Enterprise',
    'enterprise',
    'Dedicated enterprise tenant controls, unlimited scale, and SLA-backed support.',
    899.00,
    'MONTHLY',
    5000,
    1000,
    2000,
    '["White-Label Domain", "SAML SSO", "Dedicated Account Manager", "Audit Trail API", "99.99% SLA"]'::jsonb,
    'ACTIVE'
  )
ON CONFLICT (slug) DO NOTHING;

-- Default Platform Settings
INSERT INTO platform_settings (key, category, value)
VALUES
  (
    'general',
    'GENERAL',
    '{"platformName":"TETRAVATE LMS","platformDescription":"Enterprise Multi-Tenant Learning Management System","supportEmail":"support@tetravate.com","contactPhone":"+1 (800) 555-0199","defaultTimezone":"UTC","defaultLanguage":"en-US"}'::jsonb
  ),
  (
    'appearance',
    'APPEARANCE',
    '{"defaultTheme":"light","allowUserThemeOverride":true,"sidebarDefaultCollapsed":false}'::jsonb
  ),
  (
    'security',
    'SECURITY',
    '{"minPasswordLength":8,"requireUppercase":true,"requireNumbers":true,"requireSpecialChar":false,"sessionTimeoutMinutes":60,"maxFailedLoginAttempts":5,"enforceMfaForAdmins":true}'::jsonb
  ),
  (
    'configuration',
    'CONFIGURATION',
    '{"allowSelfRegistration":true,"requireOrgApproval":true,"defaultPlanSlug":"starter","trialDays":14,"enableEmailNotifications":true,"enableAuditLogging":true}'::jsonb
  )
ON CONFLICT (key) DO NOTHING;
