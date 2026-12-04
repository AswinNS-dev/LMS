import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync('./backend/data/tetravate_demo_replica.db', { readOnly: true });
const tables = db.prepare("select name from sqlite_master where type='table' and name not like 'sqlite_%' order by name").all();
const rows = [];
for (const { name } of tables) {
  try {
    const c = db.prepare('select count(*) as n from "' + name + '"').get();
    if (c.n > 0) rows.push(name + '=' + c.n);
  } catch (e) { rows.push(name + '=ERR'); }
}
console.log('tables:', tables.length);
console.log('non-empty:', rows.join(', ') || '(none)');

const auth = db.prepare("select name from sqlite_master where type='table' and name in ('users','auth_users','credentials')").all();
console.log('auth tables:', JSON.stringify(auth));
try {
  const u = db.prepare('select email, role, substr(password_hash,1,7) as hash, created_at from users order by created_at').all();
  console.log('users:', u.length);
  for (const row of u) console.log('  ', JSON.stringify(row));
} catch (e) { console.log('users query failed:', String(e.message)); }