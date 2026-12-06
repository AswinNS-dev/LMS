import app, { ensureBootstrapped } from '../backend/server.js';
import { config } from '../backend/config/env.js';

export default async function handler(req, res) {
  if (!config.jwtSecret) {
    return res.status(500).json({
      success: false,
      message: 'Server configuration error: JWT_SECRET is not set.',
      error: { code: 'SERVER_CONFIG_ERROR' },
    });
  }

  if (process.env.AUTO_DB_BOOTSTRAP === 'true') {
    await ensureBootstrapped();
  }

  return app(req, res);
}
