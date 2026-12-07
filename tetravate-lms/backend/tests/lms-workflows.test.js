import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

process.env.NODE_ENV = 'test';
process.env.DEMO_DB_MODE = '2';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'ci-test-secret';

const { default: app } = await import('../server.js');

let server;
let baseUrl;
let orgToken;
let paToken;
let lrnToken;

before(async () => {
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}/api/v1`;
      resolve();
    });
  });

  const login = async (email, password) => {
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    return data.data.token;
  };

  orgToken = await login('admin1@tetravate.local', 'OrgAdmin@2026');
  paToken = await login('platform@tetravate.local', 'Platform@2026');
  lrnToken = await login('learner1a@tetravate.local', 'Learner@2026');
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

async function api(path, token, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });
  const body = await res.json();
  return { status: res.status, body };
}

describe('Core LMS Workflows & CRUD', () => {
  it('lists public courses', async () => {
    const { status, body } = await api('/courses', null);
    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data.courses));
  });

  it('performs Organization Course CRUD and cleans up', async () => {
    const createRes = await api('/organizations/courses', orgToken, {
      method: 'POST',
      body: JSON.stringify({
        title: 'CI Automated Test Course',
        category: 'Engineering',
        status: 'PUBLISHED',
      }),
    });
    assert.equal(createRes.status, 201);
    const courseId = createRes.body.data.id;
    assert.ok(courseId);

    const updateRes = await api(`/organizations/courses/${courseId}`, orgToken, {
      method: 'PATCH',
      body: JSON.stringify({ title: 'CI Automated Test Course Updated' }),
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.title, 'CI Automated Test Course Updated');

    const delRes = await api(`/organizations/courses/${courseId}`, orgToken, {
      method: 'DELETE',
    });
    assert.equal(delRes.status, 200);
  });

  it('loads Organization, Platform Admin, and Learner dashboards', async () => {
    const orgDash = await api('/organizations/dashboard', orgToken);
    assert.equal(orgDash.status, 200);
    assert.equal(orgDash.body.success, true);

    const paDash = await api('/platform-admin/dashboard', paToken);
    assert.equal(paDash.status, 200);
    assert.equal(paDash.body.success, true);

    const lrnDash = await api('/learner/dashboard', lrnToken);
    assert.equal(lrnDash.status, 200);
    assert.equal(lrnDash.body.success, true);
  });
});
