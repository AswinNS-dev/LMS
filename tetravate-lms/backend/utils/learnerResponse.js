import { sendResponse } from './response.js';

// Shared error handling for the Phase 2 learner endpoints. Validation failures
// carry an HTTP status and a stable code; conflict responses also carry data
// (for example the conflicting study sessions or a newer note revision).
export function respondMissingSchema(res) {
  return sendResponse({
    res,
    statusCode: 503,
    message:
      'This learner feature is not available yet. Apply the learner experience schema migration.',
    error: { code: 'LEARNER_DATA_UNAVAILABLE' },
  });
}

export function isMissingSchemaError(error) {
  if (!error) return false;
  const message = String(error.message || '');
  return (
    ['42P01', '42703', '3D000', '28P01', '57P03', 'ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND', 'ECONNRESET'].includes(
      error.code
    ) ||
    /no such table|no such column/i.test(message) ||
    message.includes('ECONNREFUSED') ||
    message.includes('getaddrinfo') ||
    message.includes('does not exist') ||
    message.includes('DATABASE_URL')
  );
}

export function respondLearnerError(error, res, next) {
  if (isMissingSchemaError(error)) return respondMissingSchema(res);
  if (error && error.statusCode) {
    return sendResponse({
      res,
      statusCode: error.statusCode,
      message: error.message,
      data: error.details || null,
      error: {
        code: error.code || 'LEARNER_EXPERIENCE_ERROR',
        ...(error.details ? { details: error.details } : {}),
      },
    });
  }
  return next(error);
}
