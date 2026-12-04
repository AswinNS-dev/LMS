import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(new URL('./backend/package.json', import.meta.url));
const { Client } = require('pg');
const { sslFor } = await import('./backend/config/ssl.js');
const env = Object.fromEntries(readFileSync('./backend/.env', 'utf8').split(/\r?\n/)
  .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
  .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
for (const key of ['DATABASE_URL', 'DIRECT_URL']) {
  const url = env[key];
  const started = Date.now();
  const db = new Client({ connectionString: url, ssl: sslFor(url), connectionTimeoutMillis: 15000, query_timeout: 15000 });
  try {
    await db.connect();
    const r = await db.query('select count(*)::int as n from users');
    console.log(key, 'OK', Date.now() - started, 'ms users=', r.rows[0].n);
  } catch (err) {
    console.log(key, 'FAIL', Date.now() - started, 'ms', err.message);
  } finally {
    await db.end().catch(() => {});
  }
}