import pg from 'pg';
import { config } from './env.js';
import { logger } from '../utils/logger.js';

const { Pool } = pg;

// Single PostgreSQL connection pool for the entire application
export const pool = new Pool({
  connectionString: config.databaseUrl || undefined,
});

pool.on('error', (err) => {
  logger.error('Unexpected PostgreSQL pool error:', err.message);
});

/**
 * Execute a parameterized SQL query safely.
 * Always use $1, $2, ... placeholders to prevent SQL injection.
 */
export async function query(text, params = []) {
  return pool.query(text, params);
}

/**
 * Execute a callback inside a PostgreSQL transaction (BEGIN / COMMIT / ROLLBACK).
 */
export async function withTransaction(callback) {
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

/**
 * Verify whether PostgreSQL is reachable.
 */
export async function testConnection() {
  if (!config.databaseUrl) {
    return { connected: false, error: 'DATABASE_URL is not configured' };
  }
  try {
    await pool.query('SELECT 1');
    return { connected: true };
  } catch (err) {
    return { connected: false, error: err.message };
  }
}
