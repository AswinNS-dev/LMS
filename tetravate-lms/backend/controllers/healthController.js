import { sendResponse } from '../utils/response.js';
import { config } from '../config/env.js';
import { testConnection } from '../config/db.js';

const startTime = Date.now();

export const healthController = {
  check: async (_req, res) => {
    const uptime = Math.floor((Date.now() - startTime) / 1000);
    const dbStatus = await testConnection();
    const isOfflineDb = dbStatus.mode === 'sqlite';

    const healthData = {
      status: 'healthy',
      uptime,
      environment: config.env,
      timestamp: new Date().toISOString(),
      services: {
        database: {
          status: dbStatus.connected ? 'connected' : 'disconnected',
          mode: dbStatus.mode,
          offlineDb: isOfflineDb,
          provider: dbStatus.provider,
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
