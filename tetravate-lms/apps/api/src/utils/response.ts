import { Response } from 'express';

export interface SendResponseOptions<T> {
  res: Response;
  statusCode?: number;
  message?: string;
  data?: T;
  error?: {
    code: string;
    details?: unknown;
  };
}

export function sendResponse<T>({
  res,
  statusCode = 200,
  message = 'Success',
  data,
  error,
}: SendResponseOptions<T>) {
  const isSuccess = statusCode >= 200 && statusCode < 300;
  return res.status(statusCode).json({
    success: isSuccess,
    message,
    data,
    error,
    timestamp: new Date().toISOString(),
  });
}
