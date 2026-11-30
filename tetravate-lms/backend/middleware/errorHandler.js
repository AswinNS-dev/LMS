import { logger } from '../utils/logger.js';
import { sendResponse } from '../utils/response.js';

const DB_UNAVAILABLE_CODES = new Set(['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT', '28P01', '3D000', '57P03']);

/**
 * Centralized Express error-handling middleware.
 * Maps database & constraint errors to clean HTTP status codes without leaking internal details.
 */
export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.message || 'An unexpected server error occurred';

  // Translate PostgreSQL driver / connection errors cleanly
  if (DB_UNAVAILABLE_CODES.has(err.code) || err.name === 'AggregateError') {
    statusCode = 503;
    code = 'DATABASE_UNAVAILABLE';
    message = 'Database service is currently unavailable. Please verify PostgreSQL is running.';
  } else if (err.code === '23505') {
    statusCode = 409;
    code = 'CONFLICT';
    message = 'A record with this email or organization identifier already exists.';
  } else if (err.code === '23502' || err.code === '23503' || err.code === '22P02') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Invalid or incomplete request data.';
  } else if (statusCode >= 500 && !err.statusCode) {
    // Never expose raw SQL or internal error messages for unexpected 500s
    message = 'An unexpected server error occurred. Please try again later.';
  }

  logger.error(`Error [${code}] (${statusCode}): ${err.message}`, err.stack);

  return sendResponse({
    res,
    statusCode,
    message,
    error: {
      code,
    },
  });
}
