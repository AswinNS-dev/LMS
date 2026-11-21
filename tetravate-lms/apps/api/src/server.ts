import express, { Request, Response } from 'express';
import cors from 'cors';
import { config } from './config';
import { logger } from './utils/logger';
import { sendResponse } from './utils/response';
import { requestLogger } from './middleware/requestLogger';
import { errorHandler } from './middleware/errorHandler';

// Import module routers
import healthRouter from './modules/health/health.router';
import courseRouter from './modules/course/course.router';

const app = express();

// Global Middleware
app.use(
  cors({
    origin: [
      config.corsOrigin,
      'http://localhost:5173',
      'http://127.0.0.1:5173',
    ],
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

// Root informational endpoint
app.get('/', (_req: Request, res: Response) => {
  return sendResponse({
    res,
    statusCode: 200,
    message: 'Welcome to TETRAVATE LMS API',
    data: {
      name: 'TETRAVATE LMS Backend Service',
      version: config.version,
      docs: '/api/v1/health',
      endpoints: [
        `${config.apiPrefix}/health`,
        `${config.apiPrefix}/courses`,
      ],
    },
  });
});

// Mount modular API routes
app.use(`${config.apiPrefix}/health`, healthRouter);
app.use(`${config.apiPrefix}/courses`, courseRouter);

// 404 Not Found Handler
app.use((req: Request, res: Response) => {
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

// Start server
if (process.env.NODE_ENV !== 'test') {
  app.listen(config.port, () => {
    logger.info(`===============================================`);
    logger.info(`🚀 TETRAVATE LMS Backend Server Running`);
    logger.info(`📡 Port: ${config.port}`);
    logger.info(`🌐 Environment: ${config.env}`);
    logger.info(`🔗 Base URL: http://localhost:${config.port}${config.apiPrefix}`);
    logger.info(`🏥 Health Check: http://localhost:${config.port}${config.apiPrefix}/health`);
    logger.info(`===============================================`);
  });
}

export default app;
