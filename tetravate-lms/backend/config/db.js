import pg from 'pg';
import { config } from './env.js';
import { logger } from '../utils/logger.js';
import { getSqliteDb, sqliteQuery } from './sqliteDb.js';

const { Pool } = pg;

export const pool = new Pool({
  connectionString: config.databaseUrl || undefined,
  connectionTimeoutMillis: 3000,
});

pool.on('error', (err) => {
  logger.error('Unexpected PostgreSQL pool error:', err.message);
});

// DEMO_DB_MODE=2 forces SQLite3 Demo DB 2 (exact full-schema replica).
// DEMO_DB_MODE=1 uses PostgreSQL/Supabase and falls back to SQLite3 Demo DB 1 if unreachable.
let activeDbMode = config.demoDbMode === 2 || !config.databaseUrl ? 'sqlite' : 'postgres';

if (activeDbMode === 'sqlite') {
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
    return sqliteQuery(text, params);
  }

  try {
    return await pool.query(text, params);
  } catch (err) {
    if (isConnectionError(err)) {
      logger.warn(`PostgreSQL/Supabase unreachable (${err.message}). Switching to SQLite3 Demo DB 1.`);
      activeDbMode = 'sqlite';
      getSqliteDb(1);
      return sqliteQuery(text, params);
    }
    throw err;
  }
}

export async function withTransaction(callback) {
  if (activeDbMode === 'sqlite') {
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
    getSqliteDb(2);
    return {
      connected: true,
      mode: 'sqlite',
      demoDbMode: 2,
      provider: 'SQLite3 (Demo DB 2 - Full Replica)',
    };
  }

  if (!config.databaseUrl) {
    activeDbMode = 'sqlite';
    getSqliteDb(1);
    return {
      connected: true,
      mode: 'sqlite',
      demoDbMode: 1,
      provider: 'SQLite3 (Offline Demo DB 1)',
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
    activeDbMode = 'sqlite';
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
