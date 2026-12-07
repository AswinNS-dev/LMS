import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

process.env.NODE_ENV = 'test';
process.env.DEMO_DB_MODE = '2';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'ci-test-secret';

const { default: app } = await import('../server.js');

let server;
let baseUrl;

before(async () => {
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}/api/v1`;
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

async function api(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });
  const body = await res.json();
  return { status: res.status, body };
}

describe('Application Startup & Health', () => {
  it('GET /api/v1/health returns healthy status', async () => {
    const { status, body } = await api('/health');
    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.status, 'healthy');
  });
});

describe('Authentication & Role-Based Authorization', () => {
  it('rejects missing credentials with 400 validation error', async () => {
    const { status, body } = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin1@tetravate.local' }),
    });
    assert.equal(status, 400);
    assert.equal(body.success, false);
  });

  it('rejects invalid password with 401', async () => {
    const { status, body } = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin1@tetravate.local', password: 'WrongPassword123' }),
    });
    assert.equal(status, 401);
    assert.equal(body.success, false);
  });

  it('authenticates all 4 roles and enforces role boundaries', async () => {
    const roles = [
      { email: 'platform@tetravate.local', pass: 'Platform@2026', role: 'PLATFORM_ADMIN' },
      { email: 'admin1@tetravate.local', pass: 'OrgAdmin@2026', role: 'ORG_ADMIN' },
      { email: 'instructor1a@tetravate.local', pass: 'Instructor@2026', role: 'INSTRUCTOR' },
      { email: 'learner1a@tetravate.local', pass: 'Learner@2026', role: 'LEARNER' },
    ];

    const tokens = {};
    for (const r of roles) {
      const { status, body } = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: r.email, password: r.pass }),
      });
      assert.equal(status, 200, `Login failed for ${r.email}`);
      assert.equal(body.success, true);
      assert.equal(body.data.user.role, r.role);
      assert.ok(body.data.token);
      tokens[r.role] = body.data.token;
    }

    // Unauthenticated request to protected route -> 401
    const unauth = await api('/organizations/dashboard');
    assert.equal(unauth.status, 401);

    // Learner cannot access Organization Admin dashboard -> 403
    const forbiddenOrg = await api('/organizations/dashboard', {
      headers: { Authorization: `Bearer ${tokens.LEARNER}` },
    });
    assert.equal(forbiddenOrg.status, 403);

    // Org Admin cannot access Platform Admin dashboard -> 403
    const forbiddenPa = await api('/platform-admin/dashboard', {
      headers: { Authorization: `Bearer ${tokens.ORG_ADMIN}` },
    });
    assert.equal(forbiddenPa.status, 403);
  });
});
