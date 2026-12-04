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
const users = await db.query('select email, role, left(password_hash, 7) as hash, organization_id, created_at from users order by created_at');
console.log('supabase users:', users.rowCount);
for (const r of users.rows) console.log('  ', JSON.stringify(r));
const orgs = await db.query('select id, name, slug, status from organizations order by created_at');
console.log('organizations:', JSON.stringify(orgs.rows));
await db.end();