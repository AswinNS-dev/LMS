/**
 * TETRAVATE LMS — Supabase schema verification
 * Confirms that every application table and every design-module object exists,
 * that the design columns are present, and prints row counts for the seeded
 * catalogues. Exit code 1 when something required is missing.
 *
 * Usage: node database/supabase/verify.mjs
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { sslFor } from '../../backend/config/ssl.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..', '..');
const requireFromBackend = createRequire(join(root, 'backend', 'package.json'));
const { Client } = requireFromBackend('pg');

function loadEnvFile(file) {
  if (!existsSync(file)) return {};
  const out = {};
  for (const rawLine of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    out[line.slice(0, eq).trim()] = value;
  }
  return out;
}

const env = { ...loadEnvFile(join(root, 'backend', '.env')), ...process.env };
const connectionString = env.DIRECT_URL || env.DATABASE_URL;
if (!connectionString) {
  console.error('Missing DIRECT_URL / DATABASE_URL');
  process.exit(1);
}
// Verified against the Supabase Root 2021 CA (rejectUnauthorized: true).
const ssl = sslFor(connectionString);

const REQUIRED_TABLES = {
  'Module 01': ['organizations', 'users', 'organization_memberships', 'organization_settings', 'organization_branding', 'organization_domains'],
  'Module 02': ['roles', 'permissions', 'role_permissions', 'membership_roles', 'user_sessions', 'audit_logs'],
  'Module 03': ['courses', 'course_instructors', 'course_versions', 'course_publications', 'course_modules', 'lessons', 'learning_materials'],
  'Module 04': ['enrollments', 'lesson_progress', 'learning_activity_events', 'course_completions'],
  'Module 05': ['assessments', 'assessment_questions', 'question_options', 'assessment_attempts', 'assessment_results', 'assessment_answers'],
  'Module 06': ['ai_providers', 'ai_models', 'ai_generation_jobs', 'ai_generated_artifacts', 'ai_usage_records', 'ai_chat_sessions', 'ai_chat_messages', 'learning_recommendations', 'learner_study_plans'],
  'Module 07': ['certificates', 'certificate_templates', 'notifications', 'notification_preferences', 'analytics_event_logs', 'learning_analytics', 'reports'],
  'Module 08': ['subscription_plans', 'plan_features', 'subscriptions', 'subscription_entitlements', 'billing_invoices', 'subscription_payments', 'ai_usage_quotas', 'ai_usage_logs'],
  'Module 09': ['audit_logs', 'organization_provisioning', 'background_jobs', 'integration_configs', 'webhook_events', 'system_logs', 'feature_flags'],
  'Application': [
    'learning_resources', 'assignments', 'assignment_submissions', 'assignment_evaluations',
    'quizzes', 'question_bank', 'quiz_questions', 'quiz_attempts', 'quiz_responses', 'quiz_evaluations',
    'conversations', 'conversation_participants', 'messages',
  ],
};

const REQUIRED_VIEWS = {
  'Design views': ['certificate_issuances', 'attempt_answers', 'organization_subscriptions', 'platform_administrators'],
};

const REQUIRED_COLUMNS = {
  organizations: ['type', 'contact_phone', 'website_url', 'status', 'org_code'],
  users: ['username', 'full_name', 'auth_provider', 'external_id', 'role', 'organization_id'],
  courses: ['code', 'language', 'created_by', 'instructor_id'],
  enrollments: ['course_version_id', 'started_at', 'completed_at', 'grade', 'is_self_enrolled'],
  lessons: ['duration_sec', 'is_preview'],
  course_modules: ['course_version_id', 'is_locked'],
  assessments: ['module_id', 'assessment_type', 'total_marks', 'passing_marks', 'attempts_allowed'],
  assessment_questions: ['marks', 'is_required'],
  assessment_attempts: ['enrollment_id', 'attempt_no', 'time_taken_sec', 'is_passed'],
  certificates: ['enrollment_id', 'issue_no', 'expiry_date', 'verification_code'],
  notifications: ['priority'],
  subscription_plans: ['code', 'currency', 'ai_quota_tokens', 'is_active'],
  audit_logs: ['user_id', 'details', 'user_agent'],
};

async function main() {
  const client = new Client({
    connectionString,
    ssl,
    connectionTimeoutMillis: 20000,
  });
  await client.connect();

  let failures = 0;
  try {
    const objects = await client.query(
      `SELECT c.relname AS name, c.relkind AS kind
         FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public'`
    );
    const tables = new Set(objects.rows.filter((r) => r.kind === 'r').map((r) => r.name));
    const views = new Set(objects.rows.filter((r) => r.kind === 'v').map((r) => r.name));

    const columns = await client.query(
      `SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = 'public'`
    );
    const columnMap = new Map();
    for (const row of columns.rows) {
      if (!columnMap.has(row.table_name)) columnMap.set(row.table_name, new Set());
      columnMap.get(row.table_name).add(row.column_name);
    }

    console.log('TETRAVATE LMS — schema verification');
    console.log(`  target: ${connectionString.replace(/:[^:@/]+@/, ':****@')}`);
    console.log('');

    for (const [moduleName, list] of Object.entries(REQUIRED_TABLES)) {
      const missing = list.filter((table) => !tables.has(table));
      const status = missing.length === 0 ? 'ok  ' : 'FAIL';
      console.log(`  ${status} ${moduleName.padEnd(10)} ${list.length - missing.length}/${list.length}`);
      if (missing.length) {
        failures += missing.length;
        console.log(`       missing: ${missing.join(', ')}`);
      }
    }

    for (const [group, list] of Object.entries(REQUIRED_VIEWS)) {
      const missing = list.filter((view) => !views.has(view));
      console.log(`  ${missing.length === 0 ? 'ok  ' : 'FAIL'} ${group.padEnd(10)} ${list.length - missing.length}/${list.length}`);
      if (missing.length) {
        failures += missing.length;
        console.log(`       missing: ${missing.join(', ')}`);
      }
    }

    console.log('');
    for (const [table, requiredColumns] of Object.entries(REQUIRED_COLUMNS)) {
      const have = columnMap.get(table);
      if (!have) {
        failures += 1;
        console.log(`  FAIL ${table}: table missing`);
        continue;
      }
      const missing = requiredColumns.filter((column) => !have.has(column));
      if (missing.length) {
        failures += missing.length;
        console.log(`  FAIL ${table}: missing columns ${missing.join(', ')}`);
      } else {
        console.log(`  ok   ${table}: design columns present`);
      }
    }

    const counts = await client.query(`
      SELECT
        (SELECT count(*)::int FROM organizations) AS organizations,
        (SELECT count(*)::int FROM users) AS users,
        (SELECT count(*)::int FROM courses) AS courses,
        (SELECT count(*)::int FROM roles) AS roles,
        (SELECT count(*)::int FROM permissions) AS permissions,
        (SELECT count(*)::int FROM subscription_plans) AS plans,
        (SELECT count(*)::int FROM feature_flags) AS flags,
        (SELECT count(*)::int FROM certificate_templates) AS templates
    `);
    const c = counts.rows[0];
    console.log('');
    console.log(`  rows: organizations=${c.organizations} users=${c.users} courses=${c.courses}`);
    console.log(`  seed: roles=${c.roles} permissions=${c.permissions} plans=${c.plans} flags=${c.flags} templates=${c.templates}`);

    if (failures > 0) {
      console.log('');
      console.log(`Schema verification FAILED with ${failures} problem(s).`);
      console.log('Run: node database/supabase/apply.mjs');
      process.exitCode = 1;
    } else {
      console.log('');
      console.log('Schema verification passed.');
    }
  } finally {
    await client.end().catch(() => undefined);
  }
}

main().catch((error) => {
  console.error('Verification failed:', error.message);
  process.exit(1);
});
