/**
 * Standard JSON response helper for all REST API endpoints.
 */
export function sendResponse({
  res,
  statusCode = 200,
  message = 'Success',
  data = null,
  error = null,
}) {
  const isSuccess = statusCode >= 200 && statusCode < 300;
  return res.status(statusCode).json({
    success: isSuccess,
    message,
    data,
    error,
    timestamp: new Date().toISOString(),
  });
}
