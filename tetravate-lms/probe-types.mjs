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
const types = await db.query("select table_name, column_name, data_type, udt_name from information_schema.columns where table_schema='public' and column_name='id' and table_name in ('organizations','users','courses','enrollments','lessons','assessments','subscriptions','subscription_plans','notifications','course_modules') order by table_name");
console.log('id types:', JSON.stringify(types.rows, null, 1));
const courses = await db.query('select id, title from courses order by created_at');
console.log('courses:', JSON.stringify(courses.rows));
const users = await db.query('select id, email, role from users order by created_at');
console.log('users:', JSON.stringify(users.rows));
const subs = await db.query('select id, organization_id, plan_id, status from subscriptions');
console.log('subscriptions:', JSON.stringify(subs.rows));
await db.end();