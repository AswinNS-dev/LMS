let serverPromise = null;

async function getServer() {
  if (!serverPromise) {
    serverPromise = import('../backend/server.js').catch((err) => {
      serverPromise = null;
      throw err;
    });
  }
  return serverPromise;
}

export default async function handler(req, res) {
  try {
    const [{ default: app, ensureBootstrapped }, { config }] = await Promise.all([
      getServer(),
      import('../backend/config/env.js'),
    ]);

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
  } catch (err) {
    console.error('Vercel API invocation error:', err);
    return res.status(500).json({
      success: false,
      message: err?.message || 'Serverless function initialization failed.',
      error: { code: 'SERVER_INIT_ERROR' },
    });
  }
}
