/**
 * TETRAVATE LMS — existing-data migration over the Supabase REST API.
 *
 * The direct Postgres ports (5432/6543) are blocked on some corporate /
 * sandboxed networks while HTTPS is allowed. This variant copies the same data
 * through PostgREST on https://<project>.supabase.co/rest/v1 with the
 * service_role key, which bypasses RLS.
 *
 * Prerequisite: SUPABASE_SERVICE_ROLE_KEY must be filled in backend/.env
 * (Supabase dashboard -> Project Settings -> API -> service_role secret).
 *
 * Usage:
 *   node database/supabase/migrate-data-rest.mjs [--dry-run]
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..', '..');

function loadEnvFile(file) {
  if (!existsSync(file)) return {};
  const out = {};
  for (const rawLine of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    out[key] = value;
  }
  return out;
}

const env = { ...loadEnvFile(join(root, 'backend', '.env')), ...process.env };
const dryRun = process.argv.includes('--dry-run');
const baseUrl = (env.SUPABASE_URL || '').replace(/\/+$/, '');
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!baseUrl) {
  console.error('SUPABASE_URL is missing from backend/.env.');
  process.exit(1);
}
if (!serviceKey && !dryRun) {
  console.error('SUPABASE_SERVICE_ROLE_KEY is empty in backend/.env.');
  console.error('Fill it from Supabase dashboard -> Project Settings -> API -> service_role secret and re-run.');
  process.exit(1);
}

const sqlitePath = join(root, 'backend', 'data', 'tetravate_demo_replica.db');
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TYPE_RE = /^\s*([a-z_][a-z0-9_]*)\s+(uuid|text|varchar|character varying|integer|int|bigint|smallint|numeric|decimal|boolean|timestamptz|timestamp with time zone|timestamp|date|time|jsonb|json|text\[\]|uuid\[\]|integer\[\]|varchar\[\]|inet)/i;

function stableUuid(key) {
  const bytes = createHash('sha256').update(key).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString('hex');
  return hex.slice(0, 8) + '-' + hex.slice(8, 12) + '-' + hex.slice(12, 16) + '-' + hex.slice(16, 20) + '-' + hex.slice(20);
}

const idKey = (table, id) => table + '|' + id;

// --------------------------------------------------------- schema parsing ---

function schemaFiles() {
  const files = [];
  for (const dir of [join(root, 'database', 'schema'), join(root, 'database', 'supabase', 'migrations')]) {
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir).sort()) {
      if (!name.endsWith('.sql')) continue;
      files.push(join(dir, name));
    }
  }
  return files;
}

function parseSchema() {
  const tables = new Map();
  const tableOf = (name) => {
    if (!tables.has(name)) tables.set(name, { columns: new Map(), fks: [] });
    return tables.get(name);
  };

  for (const file of schemaFiles()) {
    let current = null;
    for (const rawLine of readFileSync(file, 'utf8').split(/\r?\n/)) {
      const line = rawLine.replace(/--.*$/, '');
      const create = line.match(/create\s+table\s+(?:if\s+not\s+exists\s+)?(?:public\.)?([a-z_][a-z0-9_]*)\s*\(/i);
      if (create) {
        current = tableOf(create[1].toLowerCase());
        continue;
      }
      if (current && /^\s*\)\s*;?\s*$/.test(line)) {
        current = null;
        continue;
      }
      if (current) {
        const fk = line.match(/foreign\s+key\s*\(\s*([a-z_][a-z0-9_]*)\s*\)\s*references\s+(?:public\.)?([a-z_][a-z0-9_]*)/i);
        if (fk) { current.fks.push({ column: fk[1], parent: fk[2].toLowerCase() }); continue; }

        const col = line.match(TYPE_RE);
        if (col) {
          const name = col[1].toLowerCase();
          const type = col[2].toLowerCase();
          current.columns.set(name, type);
          const inline = line.match(/references\s+(?:public\.)?([a-z_][a-z0-9_]*)/i);
          if (inline) current.fks.push({ column: name, parent: inline[1].toLowerCase() });
        }
        continue;
      }

      const alter = line.match(/alter\s+table\s+(?:if\s+exists\s+)?(?:public\.)?([a-z_][a-z0-9_]*)\s+add\s+column\s+(?:if\s+not\s+exists\s+)?([a-z_][a-z0-9_]*)\s+([a-z_][a-z0-9_\[\] ]*)/i);
      if (alter) {
        const t = tableOf(alter[1].toLowerCase());
        const type = alter[3].trim().split(/\s+/).slice(0, 2).join(' ');
        t.columns.set(alter[2].toLowerCase(), type);
      }
    }
  }

  return tables;
}

function orderTables(tables) {
  const names = [...tables.keys()];
  const present = new Set(names);
  const deps = new Map(names.map((n) => [n, new Set()]));
  for (const [name, def] of tables) {
    for (const fk of def.fks) {
      if (fk.parent !== name && present.has(fk.parent)) deps.get(name).add(fk.parent);
    }
  }

  const ordered = [];
  const done = new Set();
  let guard = names.length * names.length + 10;
  while (ordered.length < names.length && guard-- > 0) {
    for (const name of names) {
      if (done.has(name)) continue;
      if ([...deps.get(name)].every((dep) => done.has(dep))) {
        ordered.push(name);
        done.add(name);
      }
    }
  }
  for (const name of names) if (!done.has(name)) ordered.push(name);
  return ordered;
}

// ------------------------------------------------------------- conversion ---

function convertValue(value, type) {
  if (value === null || value === undefined) return undefined;
  if (typeof value === 'bigint') return value.toString();
  if (/\[\]$/.test(type)) {
    if (typeof value === 'string') {
      try { return JSON.parse(value); } catch { return value; }
    }
    return value;
  }
  if (type === 'json' || type === 'jsonb') {
    if (typeof value !== 'string') return value;
    try { return JSON.parse(value); } catch { return value; }
  }
  return value;
}

// ------------------------------------------------------------------ main ---

const tables = parseSchema();
const ordered = orderTables(tables);
const db = new DatabaseSync(sqlitePath, { readOnly: true });
const sourceTables = new Set(
  db.prepare("select name from sqlite_master where type = 'table' and name not like 'sqlite_%'").all().map((r) => r.name)
);

const idMap = new Map();
for (const table of ordered) {
  if (!tables.get(table).columns.has('id') || !sourceTables.has(table)) continue;
  for (const row of db.prepare('select id from "' + table.replace(/"/g, '""') + '"').all()) {
    if (row.id == null || UUID_RE.test(String(row.id))) continue;
    idMap.set(idKey(table, row.id), stableUuid(idKey(table, row.id)));
  }
}

const stats = [];
const failures = [];
let totalInserted = 0;
let totalSkipped = 0;
const started = Date.now();

for (const table of ordered) {
  if (!sourceTables.has(table)) continue;
  const def = tables.get(table);
  const columns = db.prepare('select name from pragma_table_info(?)').all(table).map((r) => r.name);
  const shared = columns.filter((c) => def.columns.has(c) || c === 'id' || c === 'created_at' || c === 'updated_at');
  if (!shared.length) continue;

  const rows = db.prepare('select * from "' + table.replace(/"/g, '""') + '"').all();
  if (!rows.length) continue;
  if (dryRun) {
    stats.push(table.padEnd(38) + String(rows.length).padStart(4) + ' row(s) (dry run)');
    continue;
  }

  let inserted = 0;
  let skipped = 0;

  for (const row of rows) {
    const record = { ...row };

    if (record.id != null && !UUID_RE.test(String(record.id))) {
      record.id = idMap.get(idKey(table, record.id));
    }
    for (const fk of def.fks) {
      const mapped = idMap.get(idKey(fk.parent, record[fk.column]));
      if (mapped) record[fk.column] = mapped;
    }

    const body = {};
    for (const column of shared) {
      const value = convertValue(record[column], def.columns.get(column) || 'text');
      if (value === undefined) continue;
      body[column] = value;
    }

    try {
      const query = def.columns.has('id') ? '?on_conflict=id' : '';
      const res = await fetch(baseUrl + '/rest/v1/' + table + query, {
        method: 'POST',
        headers: {
          apikey: serviceKey,
          Authorization: 'Bearer ' + serviceKey,
          'Content-Type': 'application/json',
          Prefer: 'resolution=ignore-duplicates,missing=default,return=representation',
        },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const written = await res.json().catch(() => []);
        if (Array.isArray(written) && written.length > 0) inserted += written.length;
        else skipped += 1;
      } else {
        const text = (await res.text()).replace(/\s+/g, ' ').slice(0, 220);
        skipped += 1;
        failures.push({ table, message: res.status + ' ' + text });
      }
    } catch (err) {
      skipped += 1;
      failures.push({ table, message: err.message });
    }
  }

  totalInserted += inserted;
  totalSkipped += skipped;
  stats.push(table.padEnd(38) + String(inserted).padStart(4) + ' inserted, ' + String(skipped).padStart(3) + ' skipped');
}

for (const line of stats) console.log('  ' + line);
console.log('');
console.log('  total: ' + totalInserted + ' inserted, ' + totalSkipped + ' skipped in ' + ((Date.now() - started) / 1000).toFixed(1) + 's');
if (failures.length) {
  console.log('');
  console.log('  failures:');
  for (const failure of failures.slice(0, 25)) console.log('    ' + failure.table + ': ' + failure.message);
  if (failures.length > 25) console.log('    ... ' + (failures.length - 25) + ' more');
}
db.close();
