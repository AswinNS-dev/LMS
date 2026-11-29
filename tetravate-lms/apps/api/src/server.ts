import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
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
    origin: true, // Allow all origins for API calls
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

// Mount modular API routes first
app.use(`${config.apiPrefix}/health`, healthRouter);
app.use(`${config.apiPrefix}/courses`, courseRouter);

// Frontend static asset serving from apps/web/dist
const webDistPath = path.resolve(__dirname, '../../web/dist');
if (fs.existsSync(webDistPath)) {
  app.use(express.static(webDistPath));
}

// Client-side single page app fallback for non-API routes
app.get('*', (req: Request, res: Response, next: NextFunction) => {
  if (req.path.startsWith(config.apiPrefix)) {
    return next();
  }
  const indexPath = path.join(webDistPath, 'index.html');
  if (fs.existsSync(indexPath)) {
    return res.sendFile(indexPath);
  }
  return sendResponse({
    res,
    statusCode: 200,
    message: 'Welcome to TETRAVATE LMS API',
    data: {
      name: 'TETRAVATE LMS Backend Service',
      version: config.version,
      health: `${config.apiPrefix}/health`,
      courses: `${config.apiPrefix}/courses`,
    },
  });
});

// 404 Not Found Handler for unmatched API routes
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
    logger.info(`🚀 TETRAVATE LMS Full-Stack Server Running`);
    logger.info(`📡 Port: ${config.port}`);
    logger.info(`🌐 Environment: ${config.env}`);
    logger.info(`🔗 Base URL: http://localhost:${config.port}${config.apiPrefix}`);
    logger.info(`🏥 Health Check: http://localhost:${config.port}${config.apiPrefix}/health`);
    logger.info(`💻 Web UI: http://localhost:${config.port}/`);
    logger.info(`===============================================`);
  });
}

export default app;
