/**
 * TETRAVATE LMS — existing-data migration into Supabase
 *
 * Copies the data of an existing local dataset into the Supabase project
 * without touching the schema (run database/supabase/apply.mjs first).
 *
 * Source, in order of preference:
 *   1. --source-db <postgres-url>     any local PostgreSQL database
 *   2. backend/data/tetravate_demo_replica.db  (SQLite demo replica, default)
 *
 * Behaviour:
 *   - every table present in both source and target is copied
 *   - only the columns that exist on both sides are written
 *   - rows are inserted in foreign-key order
 *   - ON CONFLICT DO NOTHING: existing rows (ids, emails, slugs) are preserved
 *   - per-row failures are reported and never abort the whole run
 *
 * Usage:
 *   node database/supabase/migrate-data.mjs
 *   node database/supabase/migrate-data.mjs --source-db postgresql://postgres:pw@localhost:5432/tetravate_lms
 *   node database/supabase/migrate-data.mjs --dry-run
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { sslFor } from '../../backend/config/ssl.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..', '..');
const requireFromBackend = createRequire(join(root, 'backend', 'package.json'));
const { Client } = requireFromBackend('pg');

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
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const sourceIdx = args.indexOf('--source-db');
const sourceUrl = sourceIdx !== -1 ? args[sourceIdx + 1] : null;
const sqlitePath = join(root, 'backend', 'data', 'tetravate_demo_replica.db');

const targetUrl = env.DIRECT_URL || env.DATABASE_URL;
if (!targetUrl) {
  console.error('Missing DIRECT_URL / DATABASE_URL (checked backend/.env and the environment).');
  process.exit(1);
}

const quote = (identifier) => '"' + String(identifier).replace(/"/g, '""') + '"';

// ---------------------------------------------------------------- source ---

async function openSource() {
  if (sourceUrl) {
    const client = new Client({ connectionString: sourceUrl, connectionTimeoutMillis: 15000 });
    await client.connect();
    return {
      kind: 'postgres',
      tables: async () => {
        const r = await client.query(
          "select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE' order by table_name"
        );
        return r.rows.map((row) => row.table_name);
      },
      columns: async (table) => {
        const r = await client.query(
          "select column_name from information_schema.columns where table_schema = 'public' and table_name = $1 order by ordinal_position",
          [table]
        );
        return r.rows.map((row) => row.column_name);
      },
      rows: async (table) => (await client.query('select * from ' + quote(table))).rows,
      close: () => client.end(),
    };
  }

  if (!existsSync(sqlitePath)) {
    throw new Error('No --source-db given and the SQLite demo replica was not found at ' + sqlitePath);
  }
  const db = new DatabaseSync(sqlitePath, { readOnly: true });
  return {
    kind: 'sqlite',
    tables: async () =>
      db
        .prepare("select name from sqlite_master where type = 'table' and name not like 'sqlite_%' order by name")
        .all()
        .map((row) => row.name),
    columns: async (table) => db.prepare('select name from pragma_table_info(?)').all(table).map((row) => row.name),
    rows: async (table) => db.prepare('select * from ' + quote(table)).all(),
    close: async () => db.close(),
  };
}

// ---------------------------------------------------------------- target ---

function toBoolean(value) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  const text = String(value).toLowerCase();
  if (['1', 'true', 't', 'yes'].includes(text)) return true;
  if (['0', 'false', 'f', 'no'].includes(text)) return false;
  return null;
}

function convert(value, column) {
  if (value === null || value === undefined) return null;

  if (column.arrayType) {
    if (typeof value === 'string') {
      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    }
    return value;
  }

  if (column.dataType === 'boolean') return toBoolean(value);

  if (column.dataType === 'json' || column.dataType === 'jsonb') {
    return typeof value === 'string' ? value : JSON.stringify(value);
  }

  if (typeof value === 'bigint') return value.toString();
  return value;
}

async function readTargetSchema(client) {
  const columns = await client.query(
    'select table_name, column_name, data_type, udt_name, is_generated, is_identity ' +
    'from information_schema.columns where table_schema = ' + "'public'" + ' ' +
    'order by table_name, ordinal_position'
  );
  const byTable = new Map();
  for (const row of columns.rows) {
    if (!byTable.has(row.table_name)) byTable.set(row.table_name, new Map());
    byTable.get(row.table_name).set(row.column_name, {
      dataType: row.data_type,
      arrayType: row.udt_name.startsWith('_'),
      notNull: row.is_nullable === 'NO',
      generated: row.is_generated === 'ALWAYS' || row.is_identity === 'YES',
    });
  }

  const fks = await client.query(
    'select tc.table_name as child, ccu.table_name as parent ' +
    'from information_schema.table_constraints tc ' +
    'join information_schema.constraint_column_usage ccu ' +
    'on ccu.constraint_name = tc.constraint_name and ccu.table_schema = tc.table_schema ' +
    'where tc.constraint_type = ' + "'FOREIGN KEY'" + ' and tc.table_schema = ' + "'public'"
  );

  // Single-column foreign keys, so legacy ids can be remapped consistently.
  const fkColumns = await client.query(
    'select c.conrelid::regclass::text as child, a.attname as column, ' +
    'c.confrelid::regclass::text as parent ' +
    'from pg_constraint c ' +
    'join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1] ' +
    "where c.contype = 'f' and array_length(c.conkey, 1) = 1 and c.connamespace = 'public'::regnamespace"
  );

  const byChild = new Map();
  for (const row of fkColumns.rows) {
    if (!byChild.has(row.child)) byChild.set(row.child, []);
    byChild.get(row.child).push({ column: row.column, parent: row.parent });
  }

  return { byTable, fks: fks.rows, byChild };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Deterministic UUIDv5-style key derived from the legacy id, so re-running the
// migration always produces the same target UUID for the same source row.
function stableUuid(key) {
  const bytes = createHash('sha256').update(key).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString('hex');
  return (
    hex.slice(0, 8) + '-' + hex.slice(8, 12) + '-' + hex.slice(12, 16) + '-' +
    hex.slice(16, 20) + '-' + hex.slice(20)
  );
}

const idKey = (table, id) => table + '|' + id;

// Kahn topological sort: parents before children. Cycles fall back to name order.
function orderTables(tables, fks) {
  const present = new Set(tables);
  const deps = new Map(tables.map((t) => [t, new Set()]));
  for (const { child, parent } of fks) {
    if (child === parent) continue;
    if (present.has(child) && present.has(parent)) deps.get(child).add(parent);
  }

  const ordered = [];
  const done = new Set();
  let guard = tables.length * tables.length + 10;
  while (ordered.length < tables.length && guard-- > 0) {
    for (const table of tables) {
      if (done.has(table)) continue;
      const pending = [...deps.get(table)].filter((dep) => !done.has(dep));
      if (pending.length === 0) {
        ordered.push(table);
        done.add(table);
      }
    }
  }
  for (const table of tables) if (!done.has(table)) ordered.push(table);
  return ordered;
}

// ------------------------------------------------------------------ main ---

const source = await openSource();
const target = new Client({
  connectionString: targetUrl,
  ssl: sslFor(targetUrl),
  connectionTimeoutMillis: 20000,
});
await target.connect();

let totalInserted = 0;
let totalSkipped = 0;
const failures = [];

try {
  const { byTable, fks, byChild } = await readTargetSchema(target);
  const sourceTables = (await source.tables()).filter((table) => byTable.has(table));
  const ordered = orderTables(sourceTables, fks);

  console.log('TETRAVATE LMS — existing data migration');
  console.log('  source: ' + (sourceUrl ? sourceUrl.replace(/:[^:@/]+@/, ':***@') : sqlitePath));
  console.log('  target: ' + targetUrl.replace(/:[^:@/]+@/, ':***@'));
  console.log('  tables: ' + ordered.length + (dryRun ? ' (dry run)' : ''));
  console.log('');

  // Legacy datasets contain ids such as `sub-001` or `p1000000-...` that are
  // not valid PostgreSQL UUIDs. They are rewritten to deterministic UUIDs and
  // every single-column foreign key is remapped through this table.
  const idMap = new Map();
  for (const table of ordered) {
    const targetColumns = byTable.get(table);
    if (!targetColumns.has('id')) continue;
    for (const row of await source.rows(table)) {
      if (row.id == null || UUID_RE.test(String(row.id))) continue;
      idMap.set(idKey(table, row.id), stableUuid(idKey(table, row.id)));
    }
  }

  for (const table of ordered) {
    const targetColumns = byTable.get(table);
    const tableFks = (byChild.get(table) || []).filter((fk) => byTable.has(fk.parent));
    const sourceColumns = await source.columns(table);
    const columns = sourceColumns.filter(
      (name) => targetColumns.has(name) && !targetColumns.get(name).generated
    );

    if (columns.length === 0) {
      console.log('  --   ' + table.padEnd(38) + 'no shared columns');
      continue;
    }

    const rows = await source.rows(table);
    if (rows.length === 0) continue;

    if (dryRun) {
      console.log('  ok   ' + table.padEnd(38) + rows.length + ' row(s) (dry run)');
      continue;
    }

    let inserted = 0;
    let skipped = 0;
    for (const row of rows) {
      const record = { ...row };

      const idValue = record.id;
      if (idValue != null && !UUID_RE.test(String(idValue))) {
        record.id = idMap.get(idKey(table, idValue));
      }

      for (const fk of tableFks) {
        const mapped = idMap.get(idKey(fk.parent, record[fk.column]));
        if (mapped) record[fk.column] = mapped;
      }

      // A NULL for a NOT NULL column would abort the row: let the column
      // default fill it in instead.
      const rowColumns = columns.filter(
        (name) => !(record[name] === null && targetColumns.get(name).notNull)
      );

      const placeholders = rowColumns.map((_, i) => '$' + (i + 1)).join(', ');
      const sql =
        'insert into ' + quote(table) + ' (' + rowColumns.map(quote).join(', ') + ') values (' +
        placeholders + ') on conflict do nothing';
      const values = rowColumns.map((name) => convert(record[name], targetColumns.get(name)));

      try {
        const result = await target.query(sql, values);
        inserted += result.rowCount;
        if (result.rowCount === 0) skipped += 1;
      } catch (err) {
        skipped += 1;
        failures.push({ table, message: err.message, detail: err.detail || '' });
      }
    }

    totalInserted += inserted;
    totalSkipped += skipped;
    console.log(
      '  ok   ' + table.padEnd(38) + String(inserted).padStart(4) + ' inserted, ' +
      String(skipped).padStart(3) + ' skipped'
    );
  }

  console.log('');
  console.log('  total: ' + totalInserted + ' inserted, ' + totalSkipped + ' skipped');
  if (failures.length) {
    console.log('');
    console.log('  failures:');
    for (const failure of failures.slice(0, 20)) {
      console.log('    ' + failure.table + ': ' + failure.message + (failure.detail ? ' (' + failure.detail + ')' : ''));
    }
    if (failures.length > 20) console.log('    ... ' + (failures.length - 20) + ' more');
  }
  if (!dryRun) console.log('\nDone.');
} finally {
  await source.close();
  await target.end();
}
