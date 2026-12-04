import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const root = process.cwd();
const tables = new Map();
const tableOf = (n) => { if (!tables.has(n)) tables.set(n, { columns: new Map(), fks: [] }); return tables.get(n); };
const files = [];
for (const dir of [join(root,'database','schema'), join(root,'database','supabase','migrations')]) {
  if (!existsSync(dir)) continue;
  for (const n of readdirSync(dir).sort()) if (n.endsWith('.sql')) files.push(join(dir,n));
}
const TYPE_RE = /^\s*([a-z_][a-z0-9_]*)\s+(uuid|text|varchar|character varying|integer|int|bigint|smallint|numeric|decimal|boolean|timestamptz|timestamp with time zone|timestamp|date|time|jsonb|json|text\[\]|uuid\[\]|integer\[\]|varchar\[\]|inet)/i;
for (const f of files) {
  let cur = null;
  for (const raw of readFileSync(f,'utf8').split(/\r?\n/)) {
    const line = raw.replace(/--.*$/,'');
    const c = line.match(/create\s+table\s+(?:if\s+not\s+exists\s+)?(?:public\.)?([a-z_][a-z0-9_]*)\s*\(/i);
    if (c) { cur = tableOf(c[1].toLowerCase()); continue; }
    if (cur && /^\s*\)\s*;?\s*$/.test(line)) { cur = null; continue; }
    if (!cur) continue;
    const fk = line.match(/foreign\s+key\s*\(\s*([a-z_][a-z0-9_]*)\s*\)\s*references\s+(?:public\.)?([a-z_][a-z0-9_]*)/i);
    if (fk) { cur.fks.push({ column: fk[1], parent: fk[2].toLowerCase() }); continue; }
    const col = line.match(TYPE_RE);
    if (col) { const name = col[1].toLowerCase(); cur.columns.set(name, col[2].toLowerCase()); const inl = line.match(/references\s+(?:public\.)?([a-z_][a-z0-9_]*)/i); if (inl) cur.fks.push({ column: name, parent: inl[1].toLowerCase() }); }
  }
}
const fkCount = [...tables.values()].reduce((a,t)=>a+t.fks.length,0);
console.log('tables', tables.size, 'fks', fkCount);
console.log('users fks', JSON.stringify(tables.get('users').fks));
console.log('org fks', JSON.stringify(tables.get('organizations').fks));
const noId = [...tables.entries()].filter(([n,d])=>!d.columns.has('id')).map(([n])=>n);
console.log('no id tables:', JSON.stringify(noId.slice(0,20)), 'count', noId.length);