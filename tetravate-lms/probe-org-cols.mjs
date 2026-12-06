import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(new URL('./backend/package.json', import.meta.url));
const { Client } = require('pg');
const { sslFor } = await import('./backend/config/ssl.js');
const env = Object.fromEntries(readFileSync('./backend/.env', 'utf8').split(/\r?\n/)
  .filter((l) => l.includes('=') && !l.trim().startsWith('#')).map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
const url = env.DIRECT_URL || env.DATABASE_URL;
const db = new Client({ connectionString: url, ssl: sslFor(url), connectionTimeoutMillis: 20000 });
await db.connect();
const cols = await db.query("select column_name, data_type, is_nullable, column_default from information_schema.columns where table_schema='public' and table_name='organizations' order by ordinal_position");
console.log('organizations cols:', JSON.stringify(cols.rows, null, 1));
const fks = await db.query("select conname, pg_get_constraintdef(oid) def from pg_constraint where conrelid='public.organizations'::regclass and contype='f'");
console.log('organizations fks:', JSON.stringify(fks.rows));
const t = await db.query('select id, title, course_id from learner_discussion_threads');
console.log('threads in supabase:', JSON.stringify(t.rows));
await db.end();