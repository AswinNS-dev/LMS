import pg from 'pg';
import { config } from './env.js';
import { sslFor } from './ssl.js';
import { logger } from '../utils/logger.js';

let sqliteModPromise = null;
async function loadSqlite() {
  if (!sqliteModPromise) {
    sqliteModPromise = import('./sqliteDb.js');
  }
  return sqliteModPromise;
}

const { Pool } = pg;

// Supabase (and every hosted PostgreSQL provider) requires TLS. The shared
// helper verifies the server against the Supabase Root 2021 CA with
// rejectUnauthorized: true and skips SSL only for local databases.

export const pool = new Pool({
  connectionString: config.databaseUrl || undefined,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000,
  max: parseInt(process.env.DB_POOL_MAX || '10', 10),
  ssl: sslFor(config.databaseUrl),
});

// Session-mode pool (port 5432) used only for schema bootstrap/migrations.
// Transaction-mode pooling (port 6543) cannot keep the advisory lock that
// serialises concurrent bootstrap runs.
export const migrationPool = new Pool({
  connectionString: config.directUrl || config.databaseUrl || undefined,
  connectionTimeoutMillis: 20000,
  idleTimeoutMillis: 10000,
  max: 2,
  ssl: sslFor(config.directUrl || config.databaseUrl),
});

pool.on('error', (err) => {
  logger.error('Unexpected PostgreSQL pool error:', err.message);
});

migrationPool.on('error', (err) => {
  logger.error('Unexpected PostgreSQL migration pool error:', err.message);
});

// DEMO_DB_MODE=2 forces SQLite3 Demo DB 2 (exact full-schema replica).
// DEMO_DB_MODE=1 uses PostgreSQL/Supabase and falls back to SQLite3 Demo DB 1 if unreachable.
let activeDbMode = config.demoDbMode === 2 || !config.databaseUrl ? 'sqlite' : 'postgres';

if (activeDbMode === 'sqlite') {
  const { getSqliteDb } = await loadSqlite();
  getSqliteDb(config.demoDbMode);
}

function isConnectionError(err) {
  const code = err?.code;
  return (
    code === 'ECONNREFUSED' ||
    code === 'ENOTFOUND' ||
    code === 'ETIMEDOUT' ||
    code === 'ECONNRESET' ||
    code === 'EHOSTUNREACH' ||
    code === '57P01' ||
    /connection|timeout|connect/i.test(err?.message || '')
  );
}

export function getDbMode() {
  return activeDbMode;
}

export async function query(text, params = []) {
  if (activeDbMode === 'sqlite') {
    const { sqliteQuery } = await loadSqlite();
    return sqliteQuery(text, params);
  }

  try {
    return await pool.query(text, params);
  } catch (err) {
    if (isConnectionError(err) && !process.env.VERCEL) {
      logger.warn(`PostgreSQL/Supabase unreachable (${err.message}). Switching to SQLite3 Demo DB 1.`);
      activeDbMode = 'sqlite';
      const { getSqliteDb, sqliteQuery } = await loadSqlite();
      getSqliteDb(1);
      return sqliteQuery(text, params);
    }
    throw err;
  }
}

export async function withTransaction(callback) {
  if (activeDbMode === 'sqlite') {
    const { getSqliteDb, sqliteQuery } = await loadSqlite();
    const sqlite = getSqliteDb(config.demoDbMode);
    sqlite.exec('BEGIN');
    try {
      const clientProxy = { query: (t, p) => Promise.resolve(sqliteQuery(t, p)) };
      const result = await callback(clientProxy);
      sqlite.exec('COMMIT');
      return result;
    } catch (err) {
      sqlite.exec('ROLLBACK');
      throw err;
    }
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackErr) {
      logger.error('Transaction rollback failed:', rollbackErr.message);
    }
    throw err;
  } finally {
    client.release();
  }
}

export async function testConnection() {
  if (config.demoDbMode === 2) {
    activeDbMode = 'sqlite';
    const { getSqliteDb } = await loadSqlite();
    getSqliteDb(2);
    return {
      connected: true,
      mode: 'sqlite',
      demoDbMode: 2,
      provider: 'SQLite3 (Demo DB 2 - Full Replica)',
    };
  }

  if (!config.databaseUrl) {
    if (process.env.VERCEL) {
      throw new Error('DATABASE_URL environment variable is required in Vercel production.');
    }
    activeDbMode = 'sqlite';
    const { getSqliteDb } = await loadSqlite();
    getSqliteDb(1);
    return {
      connected: true,
      mode: 'sqlite',
      demoDbMode: 1,
      provider: 'SQLite3 (Offline Demo DB 1)',
    };
  }

  if (activeDbMode === 'sqlite') {
    const { getSqliteDb } = await loadSqlite();
    getSqliteDb(config.demoDbMode || 1);
    return {
      connected: true,
      mode: 'sqlite',
      demoDbMode: config.demoDbMode || 1,
      provider:
        config.demoDbMode === 2
          ? 'SQLite3 (Demo DB 2 - Full Replica)'
          : 'SQLite3 (Offline Demo DB 1)',
    };
  }

  try {
    await pool.query('SELECT 1');
    activeDbMode = 'postgres';
    return {
      connected: true,
      mode: 'postgres',
      demoDbMode: 1,
      provider: 'PostgreSQL / Supabase (pg)',
    };
  } catch (err) {
    if (process.env.VERCEL) {
      throw err;
    }
    activeDbMode = 'sqlite';
    const { getSqliteDb } = await loadSqlite();
    getSqliteDb(1);
    return {
      connected: true,
      mode: 'sqlite',
      demoDbMode: 1,
      provider: 'SQLite3 (Offline Demo DB 1)',
      fallbackReason: err.message,
    };
  }
}
