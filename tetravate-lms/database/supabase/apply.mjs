/**
 * TETRAVATE LMS — Supabase migration runner
 *
 * Applies, in order:
 *   1. the application PostgreSQL schema (database/schema/*.sql)
 *   2. the design-alignment migrations (database/supabase/migrations/*.sql)
 *   3. optional demo/reference seeds
 *
 * Usage:
 *   node database/supabase/apply.mjs            # schema + migrations
 *   node database/supabase/apply.mjs --seed     # also apply seed data
 *   node database/supabase/apply.mjs --dry-run  # print the plan only
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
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
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    out[key] = value;
  }
  return out;
}

const env = { ...loadEnvFile(join(root, 'backend', '.env')), ...process.env };
const args = new Set(process.argv.slice(2));
const dryRun = args.has('--dry-run');
const forceSeed = args.has('--seed');

const connectionString = env.DIRECT_URL || env.DATABASE_URL;
if (!connectionString) {
  console.error('Missing DIRECT_URL / DATABASE_URL (checked backend/.env and the environment).');
  process.exit(1);
}

// Verified against the Supabase Root 2021 CA (rejectUnauthorized: true).
const ssl = sslFor(connectionString);

const SCHEMA_FILES = [
  'database/schema/001_initial_schema.sql',
  'database/schema/003_learner_module.sql',
  'database/schema/003_instructor_course_content.sql',
  'database/schema/004_instructor_assignments.sql',
  'database/schema/005_instructor_assessments.sql',
  'database/schema/006_instructor_teaching_operations.sql',
  'database/schema/007_organization_module_extensions.sql',
  'database/schema/008_platform_admin_module.sql',
  'database/schema/009_instructor_messaging.sql',
  'database/schema/010_learner_experience.sql',
];

const DESIGN_FILES = [
  'database/supabase/migrations/00_extensions.sql',
  'database/supabase/migrations/10_design_alignment.sql',
  'database/supabase/migrations/11_design_alignment_ai_billing_ops.sql',
  'database/supabase/migrations/12_app_enum_alignment.sql',
  'database/supabase/migrations/20_compat_views.sql',
  'database/supabase/migrations/30_indexes.sql',
  'database/supabase/migrations/40_triggers.sql',
  'database/supabase/migrations/50_rls.sql',
  'database/supabase/migrations/90_seed_reference.sql',
];

const SEED_FILES = [
  'database/schema/002_seed_data.sql',
  'database/schema/004_learner_demo_seed.sql',
  'database/seed/008_platform_admin_seed.sql',
];

const plan = [...SCHEMA_FILES, ...DESIGN_FILES];

if (dryRun) {
  console.log('Migration plan (order matters):');
  plan.forEach((file, i) => console.log(`  ${String(i + 1).padStart(2, '0')}. ${file}`));
  if (forceSeed) SEED_FILES.forEach((file) => console.log(`  --. ${file} (seed)`));
  process.exit(0);
}

async function connect() {
  const client = new Client({
    connectionString,
    ssl,
    connectionTimeoutMillis: 20000,
    statement_timeout: 0,
    query_timeout: 0,
  });
  await client.connect();
  return client;
}

async function applyFile(client, relativePath) {
  const absolute = join(root, relativePath);
  if (!existsSync(absolute)) {
    throw new Error(`Migration file not found: ${relativePath}`);
  }
  const sql = readFileSync(absolute, 'utf8');
  const checksum = createHash('sha256').update(sql).digest('hex');
  const started = Date.now();
  await client.query(sql);
  const ms = Date.now() - started;
  await client.query(
    `INSERT INTO schema_migrations (filename, checksum, applied_at)
     VALUES ($1, $2, NOW())
     ON CONFLICT (filename) DO UPDATE
     SET checksum = EXCLUDED.checksum, applied_at = NOW()`,
    [relativePath, checksum]
  );
  console.log(`  ok  ${relativePath} (${ms} ms)`);
}

async function main() {
  console.log('TETRAVATE LMS — Supabase migration');
  console.log(`  target: ${connectionString.replace(/:[^:@/]+@/, ':****@')}`);

  let client;
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      client = await connect();
      break;
    } catch (error) {
      lastError = error;
      console.warn(`  connection attempt ${attempt} failed: ${error.message}`);
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
  if (!client) {
    console.error('Unable to connect to the database.');
    console.error(lastError?.message || 'unknown error');
    process.exit(1);
  }

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename TEXT PRIMARY KEY,
        checksum TEXT NOT NULL,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    console.log('\n[1/3] Application schema');
    for (const file of SCHEMA_FILES) await applyFile(client, file);

    console.log('\n[2/3] Design alignment');
    for (const file of DESIGN_FILES) await applyFile(client, file);

    console.log('\n[3/3] Seeds');
    const { rows } = await client.query('SELECT count(*)::int AS count FROM organizations');
    const isEmpty = rows[0].count === 0;
    if (forceSeed || isEmpty) {
      for (const file of SEED_FILES) await applyFile(client, file);
    } else {
      console.log('  skipped (organizations already exist; use --seed to force)');
    }

    const summary = await client.query(`
      SELECT
        (SELECT count(*)::int FROM information_schema.tables
          WHERE table_schema = 'public' AND table_type = 'BASE TABLE') AS tables,
        (SELECT count(*)::int FROM information_schema.views
          WHERE table_schema = 'public') AS views,
        (SELECT count(*)::int FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
          WHERE n.nspname = 'public' AND p.proname = 'set_updated_at') AS updated_at_fn
    `);

    console.log('\nDone.');
    console.log(`  tables: ${summary.rows[0].tables}`);
    console.log(`  views:  ${summary.rows[0].views}`);
    console.log('  Next: node database/supabase/verify.mjs');
  } catch (error) {
    console.error('\nMigration failed:');
    console.error(`  ${error.message}`);
    if (error.detail) console.error(`  detail: ${error.detail}`);
    if (error.hint) console.error(`  hint:   ${error.hint}`);
    if (error.position) console.error(`  position: ${error.position}`);
    process.exitCode = 1;
  } finally {
    await client.end().catch(() => undefined);
  }
}

main();
