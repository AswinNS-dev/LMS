import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const root = process.cwd();
const tables = new Map();
const files = [];
for (const dir of [join(root,'database','schema'), join(root,'database','supabase','migrations')]) {
  if (!existsSync(dir)) continue;
  for (const n of readdirSync(dir).sort()) if (n.endsWith('.sql')) files.push(join(dir,n));
}
for (const f of files) {
  let cur = null;
  for (const raw of readFileSync(f,'utf8').split(/\r?\n/)) {
    const line = raw.replace(/--.*$/,'');
    const c = line.match(/create\s+table\s+(?:if\s+not\s+exists\s+)?(?:public\.)?([a-z_][a-z0-9_]*)\s*\(/i);
    if (c) { cur = c[1].toLowerCase(); tables.set(cur, 1); continue; }
    if (cur && /^\s*\)\s*;?\s*$/.test(line)) { cur = null; }
  }
}
const db = new DatabaseSync('./backend/data/tetravate_demo_replica.db', { readOnly: true });
const src = db.prepare("select name from sqlite_master where type='table' and name not like 'sqlite_%'").all().map((r)=>r.name);
console.log('parsed tables:', tables.size, 'source:', src.length);
console.log('missing from parser:', JSON.stringify(src.filter((s)=>!tables.has(s))));
console.log('parser-only:', JSON.stringify([...tables.keys()].filter((t)=>!src.includes(t))));