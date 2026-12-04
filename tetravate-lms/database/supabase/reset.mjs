/**
 * TETRAVATE LMS — reset the Supabase application schema.
 *
 * Drops every object in the `public` schema (tables, views, functions, triggers,
 * policies) so the migrations in database/supabase/migrations can be applied
 * from scratch. Auth/storage schemas owned by Supabase are untouched.
 *
 * Usage:
 *   node database/supabase/reset.mjs --yes
 */
import { existsSync, readFileSync } from 'node:fs';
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
    out[line.slice(0, eq).trim()] = line.slice(eq + 1).trim().replace(/^['\"]|['\"]$/g, '');
  }
  return out;
}

const env = { ...loadEnvFile(join(root, 'backend', '.env')), ...process.env };
const url = env.DIRECT_URL || env.DATABASE_URL;
if (!url) {
  console.error('Missing DIRECT_URL / DATABASE_URL.');
  process.exit(1);
}
if (!process.argv.includes('--yes')) {
  console.error('Refusing to drop the public schema without --yes.');
  process.exit(1);
}

const db = new Client({ connectionString: url, ssl: sslFor(url), connectionTimeoutMillis: 20000 });
await db.connect();
try {
  console.log('Resetting public schema ...');
  await db.query('drop schema if exists public cascade');
  await db.query('create schema public');
  await db.query('grant usage on schema public to public');
  await db.query('grant all on schema public to postgres, anon, authenticated, service_role');
  await db.query('alter default privileges in schema public grant all on tables to postgres, anon, authenticated, service_role');
  await db.query('alter default privileges in schema public grant all on sequences to postgres, anon, authenticated, service_role');
  await db.query('alter default privileges in schema public grant all on functions to postgres, anon, authenticated, service_role');
  console.log('Done. Next: node database/supabase/apply.mjs');
} finally {
  await db.end();
}