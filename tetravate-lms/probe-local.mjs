import { createRequire } from 'node:module';
const require = createRequire(new URL('./backend/package.json', import.meta.url));
const { Client } = require('pg');

const candidates = [
  'postgresql://postgres:postgrespassword@localhost:5432/tetravate_lms',
  'postgresql://postgres:postgres@localhost:5432/tetravate_lms',
  'postgresql://postgres:postgrespassword@127.0.0.1:5432/postgres',
  'postgresql://postgres:postgres@127.0.0.1:5432/postgres',
];
for (const url of candidates) {
  const c = new Client({ connectionString: url, connectionTimeoutMillis: 4000 });
  try {
    await c.connect();
    const db = await c.query('select current_database() as db, version() as v');
    console.log('CONNECTED', url.replace(/:[^:@/]+@/, ':***@'), '->', db.rows[0].db);
    const t = await c.query("select count(*)::int n from information_schema.tables where table_schema='public'");
    const u = await c.query("select to_regclass('public.users') is not null as has_users");
    console.log('  public tables:', t.rows[0].n, '| users table:', u.rows[0].has_users);
    if (u.rows[0].has_users) {
      const cnt = await c.query('select count(*)::int n from users');
      console.log('  users rows:', cnt.rows[0].n);
      const emails = await c.query('select email, role from users order by created_at limit 10');
      console.log('  sample users:', JSON.stringify(emails.rows));
    }
    await c.end();
    break;
  } catch (e) {
    console.log('FAIL', url.replace(/:[^:@/]+@/, ':***@'), '->', (e.code || '') + ' ' + String(e.message).slice(0, 80));
  }
}