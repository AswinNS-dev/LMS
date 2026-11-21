import { Request, Response } from 'express';
import { sendResponse } from '../../utils/response';
import { config } from '../../config';

const startTime = Date.now();

export const healthController = {
  check: async (_req: Request, res: Response) => {
    const uptime = Math.floor((Date.now() - startTime) / 1000);

    const healthData = {
      status: 'healthy',
      uptime,
      environment: config.env,
      timestamp: new Date().toISOString(),
      services: {
        database: {
          status: 'ready',
          provider: 'PostgreSQL (Prisma)',
        },
        api: {
          status: 'running',
          version: config.version,
          port: config.port,
        },
      },
      system: {
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
      },
    };

    return sendResponse({
      res,
      statusCode: 200,
      message: 'TETRAVATE LMS API is operating normally',
      data: healthData,
    });
  },
};
