import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync('./backend/data/tetravate_demo_replica.db', { readOnly: true });
for (const t of ['organizations','users','subscription_plans','subscriptions','notifications','course_modules','courses','lessons','assessments']) {
  const rows = db.prepare('select id from "' + t + '"').all();
  console.log(t + ':', JSON.stringify(rows.map((r) => r.id)));
}
const u = db.prepare('select email, organization_id from users').all();
console.log('user orgs:', JSON.stringify(u));
const o = db.prepare('select id, name, slug from organizations').all();
console.log('orgs:', JSON.stringify(o));