import express from 'express';
import cors from 'cors';
import { config } from './config/env.js';
import { bootstrapDatabase } from './config/dbBootstrap.js';
import { logger } from './utils/logger.js';
import { sendResponse } from './utils/response.js';
import { requestLogger } from './middleware/requestLogger.js';
import { errorHandler } from './middleware/errorHandler.js';
import apiRoutes from './routes/index.js';

const app = express();

// Global Middleware
const configuredOrigins = String(config.corsOrigin || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const allowedOrigins = new Set([
  ...configuredOrigins,
  ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
  ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`]
    : []),
  'http://localhost:5173',
  'http://127.0.0.1:5173',
]);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);
// Learner document uploads carry a base64 payload. Allow a larger JSON body for
// that single endpoint only; every other route keeps the default limit.
app.use(config.apiPrefix + '/learner/experience/documents', express.json({ limit: '8mb' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

// Root informational endpoint
app.get('/', (_req, res) => {
  return sendResponse({
    res,
    statusCode: 200,
    message: 'Welcome to TETRAVATE LMS API',
    data: {
      name: 'TETRAVATE LMS Backend Service',
      version: config.version,
      docs: `${config.apiPrefix}/health`,
      endpoints: [
        `${config.apiPrefix}/health`,
        `${config.apiPrefix}/auth`,
        `${config.apiPrefix}/courses`,
        `${config.apiPrefix}/organizations`,
        `${config.apiPrefix}/enrollments`,
        `${config.apiPrefix}/learner`,
        `${config.apiPrefix}/instructor`,
        `${config.apiPrefix}/platform-admin`,
      ],
    },
  });
});

// Mount REST API routes
app.use(config.apiPrefix, apiRoutes);

// 404 Not Found Handler
app.use((req, res) => {
  return sendResponse({
    res,
    statusCode: 404,
    message: `Cannot ${req.method} ${req.originalUrl}`,
    error: {
      code: 'ROUTE_NOT_FOUND',
      details: { path: req.originalUrl, method: req.method },
    },
  });
});

// Centralized Error Handling Middleware
app.use(errorHandler);

let bootstrapPromise = null;
export async function ensureBootstrapped() {
  if (!bootstrapPromise) {
    bootstrapPromise = bootstrapDatabase().catch((err) => {
      bootstrapPromise = null;
      throw err;
    });
  }
  return bootstrapPromise;
}

if (!process.env.VERCEL && process.env.NODE_ENV !== 'test') {
  try {
    await ensureBootstrapped();
  } catch (err) {
    logger.error('Database bootstrap failed:', err.message);
    process.exit(1);
  }

  app.listen(config.port, () => {
    logger.info('===============================================');
    logger.info('TETRAVATE LMS Backend Server Running');
    logger.info(`Port: ${config.port}`);
    logger.info(`Environment: ${config.env}`);
    logger.info(`Base URL: http://localhost:${config.port}${config.apiPrefix}`);
    logger.info(`Health Check: http://localhost:${config.port}${config.apiPrefix}/health`);
    logger.info('===============================================');
  });
}

export default app;
