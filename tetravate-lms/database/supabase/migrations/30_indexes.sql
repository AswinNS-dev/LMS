-- ===========================================================================
-- TETRAVATE LMS — Supabase supplementary indexes
-- Indexes for the design-aligned tables and foreign keys. Idempotent.
-- ===========================================================================

CREATE INDEX IF NOT EXISTS idx_org_memberships_org ON organization_memberships(organization_id);
CREATE INDEX IF NOT EXISTS idx_org_memberships_user ON organization_memberships(user_id);
CREATE INDEX IF NOT EXISTS idx_org_domains_org ON organization_domains(organization_id);

CREATE INDEX IF NOT EXISTS idx_roles_org ON roles(organization_id);
CREATE INDEX IF NOT EXISTS idx_membership_roles_membership ON membership_roles(membership_id);
CREATE INDEX IF NOT EXISTS idx_membership_roles_role ON membership_roles(role_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_user ON user_sessions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_course_instructors_course ON course_instructors(course_id);
CREATE INDEX IF NOT EXISTS idx_course_instructors_membership ON course_instructors(membership_id);
CREATE INDEX IF NOT EXISTS idx_course_versions_course ON course_versions(course_id, version_no DESC);
CREATE INDEX IF NOT EXISTS idx_course_publications_course ON course_publications(course_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_course_modules_version ON course_modules(course_version_id);
CREATE INDEX IF NOT EXISTS idx_learning_materials_lesson ON learning_materials(lesson_id);
CREATE INDEX IF NOT EXISTS idx_learning_materials_course ON learning_materials(course_id);
CREATE INDEX IF NOT EXISTS idx_learning_materials_org ON learning_materials(organization_id);

CREATE INDEX IF NOT EXISTS idx_enrollments_version ON enrollments(course_version_id);
CREATE INDEX IF NOT EXISTS idx_learning_activity_org_time ON learning_activity_events(organization_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_learning_activity_enrollment ON learning_activity_events(enrollment_id);
CREATE INDEX IF NOT EXISTS idx_learning_activity_user ON learning_activity_events(user_id, occurred_at DESC);

CREATE INDEX IF NOT EXISTS idx_assessments_module ON assessments(module_id);
CREATE INDEX IF NOT EXISTS idx_question_options_question ON question_options(question_id, position);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_enrollment ON assessment_attempts(enrollment_id);
CREATE INDEX IF NOT EXISTS idx_assessment_results_attempt ON assessment_results(attempt_id);

CREATE INDEX IF NOT EXISTS idx_ai_models_provider ON ai_models(provider_id);
CREATE INDEX IF NOT EXISTS idx_ai_jobs_org_status ON ai_generation_jobs(organization_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_artifacts_job ON ai_generated_artifacts(job_id);
CREATE INDEX IF NOT EXISTS idx_ai_usage_records_org ON ai_usage_records(organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_chat_sessions_user ON ai_chat_sessions(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_chat_messages_session ON ai_chat_messages(session_id, created_at);
CREATE INDEX IF NOT EXISTS idx_learning_recommendations_user ON learning_recommendations(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_learner_study_plans_user ON learner_study_plans(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_certificate_templates_org ON certificate_templates(organization_id);
CREATE INDEX IF NOT EXISTS idx_certificates_enrollment ON certificates(enrollment_id);
CREATE INDEX IF NOT EXISTS idx_notification_preferences_user ON notification_preferences(user_id, organization_id);
CREATE INDEX IF NOT EXISTS idx_analytics_event_logs_org_time ON analytics_event_logs(organization_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_learning_analytics_org_period ON learning_analytics(organization_id, period_start DESC);
CREATE INDEX IF NOT EXISTS idx_reports_org ON reports(organization_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_plan_features_plan ON plan_features(plan_id);
CREATE INDEX IF NOT EXISTS idx_subscription_entitlements_sub ON subscription_entitlements(organization_subscription_id);
CREATE INDEX IF NOT EXISTS idx_billing_invoices_org ON billing_invoices(organization_id, issued_at DESC);
CREATE INDEX IF NOT EXISTS idx_subscription_payments_invoice ON subscription_payments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_ai_usage_logs_org_time ON ai_usage_logs(organization_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_org_provisioning_org ON organization_provisioning(organization_id);
CREATE INDEX IF NOT EXISTS idx_background_jobs_status ON background_jobs(status, scheduled_at);
CREATE INDEX IF NOT EXISTS idx_integration_configs_org ON integration_configs(organization_id);
CREATE INDEX IF NOT EXISTS idx_webhook_events_org ON webhook_events(organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_system_logs_level_time ON system_logs(level, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feature_flags_key ON feature_flags(feature_key);
