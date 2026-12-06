import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { migrationPool, getDbMode, testConnection } from './db.js';
import { logger } from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const databaseDir = path.resolve(__dirname, '../../database');

// Schema files are applied in dependency order. Every file is idempotent, so
// an existing database can be upgraded safely on the next backend start.
const SCHEMA_FILES = [
  'schema/001_initial_schema.sql',
  'schema/003_learner_module.sql',
  'schema/003_instructor_course_content.sql',
  'schema/004_instructor_assignments.sql',
  'schema/005_instructor_assessments.sql',
  'schema/006_instructor_teaching_operations.sql',
  'schema/007_organization_module_extensions.sql',
  'schema/008_platform_admin_module.sql',
  'schema/009_instructor_messaging.sql',
  'schema/010_learner_experience.sql',

  // Design-aligned Supabase migrations (modules 01-09).
  'supabase/migrations/00_extensions.sql',
  'supabase/migrations/10_design_alignment.sql',
  'supabase/migrations/11_design_alignment_ai_billing_ops.sql',
  'supabase/migrations/12_app_enum_alignment.sql',
  'supabase/migrations/20_compat_views.sql',
  'supabase/migrations/30_indexes.sql',
  'supabase/migrations/40_triggers.sql',
  'supabase/migrations/50_rls.sql',
  'supabase/migrations/90_seed_reference.sql',
];

// Demo seeds are development fixtures. They use fixed IDs and ON CONFLICT
// DO NOTHING, so applying them more than once is safe.
const SEED_FILES = [
  'schema/002_seed_data.sql',
  'schema/004_learner_demo_seed.sql',
  'seed/008_platform_admin_seed.sql',
];

const REQUIRED_TABLES = [
  'organizations',
  'users',
  'courses',
  'enrollments',
  'course_modules',
  'lessons',
  'lesson_resources',
  'lesson_progress',
  'assessments',
  'assessment_questions',
  'assessment_attempts',
  'assessment_answers',
  'certificates',
  'notifications',
  'course_lessons',
  'learning_resources',
  'quizzes',
  'question_bank',
  'quiz_questions',
  'quiz_attempts',
  'quiz_responses',
  'quiz_evaluations',
  'conversations',
  'messages',

  // Design-aligned tables (modules 01-09).
  'organization_memberships',
  'organization_settings',
  'roles',
  'permissions',
  'course_versions',
  'learning_materials',
  'question_options',
  'assessment_results',
  'certificate_templates',
  'plan_features',
  'feature_flags',
  'background_jobs',
  'system_logs',
];

const LOCK_KEY = 'tetravate_lms_schema_bootstrap';

function checksum(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

async function ensureMigrationsTable(client) {
  await client.query(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
       filename TEXT PRIMARY KEY,
       checksum TEXT NOT NULL,
       applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
     )`
  );
}

async function listMissingTables(client) {
  const result = await client.query(
    `SELECT tablename
     FROM pg_tables
     WHERE schemaname = 'public'`
  );
  const present = new Set(result.rows.map((row) => row.tablename));
  return REQUIRED_TABLES.filter((table) => !present.has(table));
}

async function applyFiles(client, files, options = {}) {
  const { force = false, label = 'schema' } = options;
  const applied = [];

  for (const relativePath of files) {
    const absolutePath = path.join(databaseDir, relativePath);
    const sql = await fs.readFile(absolutePath, 'utf8');
    if (!sql.trim()) continue;

    const digest = checksum(sql);
    const existing = await client.query(
      'SELECT checksum FROM schema_migrations WHERE filename = $1',
      [relativePath]
    );

    if (!force && existing.rows[0]?.checksum === digest) continue;

    logger.info(`Applying database ${label}: ${relativePath}`);
    await client.query(sql);
    await client.query(
      `INSERT INTO schema_migrations (filename, checksum)
       VALUES ($1, $2)
       ON CONFLICT (filename) DO UPDATE
       SET checksum = EXCLUDED.checksum, applied_at = NOW()`,
      [relativePath, digest]
    );
    applied.push(relativePath);
  }

  return applied;
}

/**
 * Boot the PostgreSQL schema and demo fixtures on backend startup.
 *
 * - Fresh database: creates every module table and loads the demo data.
 * - Existing database: applies only files that are new or changed and repairs
 *   missing tables. Demo seeds are skipped so real data is never mixed with fixtures.
 * - SQLite fallback: logs that PostgreSQL is required; the fallback does not
 *   contain the instructor/quiz schema.
 *
 * Set AUTO_DB_BOOTSTRAP=false or AUTO_DB_SEED=false to opt out.
 */
export async function bootstrapDatabase() {
  const autoDbBootstrap =
    process.env.NODE_ENV !== 'production' && process.env.AUTO_DB_BOOTSTRAP !== 'false';
  const autoDbSeed =
    process.env.NODE_ENV !== 'production' && process.env.AUTO_DB_SEED !== 'false';

  if (!autoDbBootstrap) {
    logger.info('Database bootstrap disabled (AUTO_DB_BOOTSTRAP=false).');
    return;
  }

  if (getDbMode() === 'sqlite') {
    logger.warn(
      'Database bootstrap skipped: PostgreSQL is not configured. ' +
      'Set DATABASE_URL in backend/.env to use the instructor and quiz features.'
    );
    return;
  }

  const conn = await testConnection();
  if (conn.mode === 'sqlite' || getDbMode() === 'sqlite') {
    logger.warn(
      `Database bootstrap skipped (${conn.fallbackReason || 'SQLite mode active'}).`
    );
    return;
  }

  const client = await migrationPool.connect();
  let locked = false;

  try {
    await client.query('SELECT pg_advisory_lock(hashtext($1))', [LOCK_KEY]);
    locked = true;

    await ensureMigrationsTable(client);
    const missingBefore = await listMissingTables(client);

    // A fresh database has no organizations table yet. If the table exists,
    // use its row count so a schema-only database can still receive fixtures.
    let isEmpty = missingBefore.includes('organizations');
    if (!isEmpty) {
      const organizationCount = await client.query(
        'SELECT COUNT(*)::int AS count FROM organizations'
      );
      isEmpty = organizationCount.rows[0].count === 0;
    }

    if (missingBefore.length) {
      logger.info(`Database is missing ${missingBefore.length} table(s); applying schema.`);
    }

    const appliedSchema = await applyFiles(client, SCHEMA_FILES, {
      force: missingBefore.length > 0,
    });

    let appliedSeeds = [];
    if (autoDbSeed && isEmpty) {
      appliedSeeds = await applyFiles(client, SEED_FILES, {
        force: true,
        label: 'seed',
      });
    } else if (autoDbSeed) {
      logger.info('Existing database data found; demo seed skipped.');
    }

    const missingAfter = await listMissingTables(client);
    if (missingAfter.length) {
      throw new Error(`Database schema is incomplete: ${missingAfter.join(', ')}`);
    }

    if (appliedSchema.length || appliedSeeds.length) {
      logger.info(
        `Database ready: ${appliedSchema.length} schema file(s), ${appliedSeeds.length} seed file(s) applied.`
      );
    } else {
      logger.info('Database schema and seed data are up to date.');
    }
  } finally {
    if (locked) {
      try {
        await client.query('SELECT pg_advisory_unlock(hashtext($1))', [LOCK_KEY]);
      } catch {
        // The connection is released below; the advisory lock ends with it.
      }
    }
    client.release();
  }
}
