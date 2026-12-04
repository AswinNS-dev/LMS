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
const fk = await db.query(
  'select c.conrelid::regclass::text as child, a.attname as column, ' +
  'c.confrelid::regclass::text as parent ' +
  'from pg_constraint c ' +
  'join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1] ' +
  "where c.contype = 'f' and array_length(c.conkey, 1) = 1 and c.connamespace = 'public'::regnamespace"
);
console.log('fk count', fk.rowCount);
console.log('sample', JSON.stringify(fk.rows.slice(0, 6)));
console.log('org fks', JSON.stringify(fk.rows.filter((r) => r.child === 'organizations')));
console.log('subs fks', JSON.stringify(fk.rows.filter((r) => r.child === 'subscriptions')));
await db.end();