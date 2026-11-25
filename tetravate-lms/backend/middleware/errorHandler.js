import { logger } from '../utils/logger.js';
import { sendResponse } from '../utils/response.js';

/**
 * Centralized Express error-handling middleware.
 */
export function errorHandler(err, _req, res, _next) {
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';
  const code = err.code || 'INTERNAL_SERVER_ERROR';

  logger.error(`Error [${code}]: ${message}`, err.stack);

  return sendResponse({
    res,
    statusCode,
    message,
    error: {
      code,
      details: err.details || null,
    },
  });
}
