import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(new URL('./backend/package.json', import.meta.url));
const { Client } = require('pg');
const { sslFor } = await import('./backend/config/ssl.js');
const env = Object.fromEntries(readFileSync('./backend/.env', 'utf8').split(/\r?\n/)
  .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
  .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
const url = env.DIRECT_URL || env.DATABASE_URL;
const db = new Client({ connectionString: url, ssl: sslFor(url), connectionTimeoutMillis: 20000 });
await db.connect();
const users = await db.query("select u.email, u.role, u.organization_id, o.name as org from users u left join organizations o on o.id = u.organization_id order by u.created_at");
console.log('users:', JSON.stringify(users.rows, null, 1));
const cons = await db.query("select conrelid::regclass::text as tbl, conname, pg_get_constraintdef(oid) as def from pg_constraint where contype='c' and conrelid::regclass::text in ('learner_practice_sessions','learner_preferences','learner_practice_questions','learner_accessibility_preferences') order by 1,2");
console.log('checks:', JSON.stringify(cons.rows, null, 1));
const cols = await db.query("select table_name, column_name, data_type, numeric_precision, numeric_scale from information_schema.columns where table_name in ('learner_accessibility_preferences') and data_type='numeric'");
console.log('numeric cols:', JSON.stringify(cols.rows));
await db.end();