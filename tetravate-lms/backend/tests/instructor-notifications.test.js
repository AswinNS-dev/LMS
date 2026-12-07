import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

process.env.NODE_ENV = 'test';
process.env.DEMO_DB_MODE = '2';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'ci-test-secret';

const { default: app } = await import('../server.js');

let server;
let baseUrl;
let instToken;
let orgToken;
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

  instToken = await login('instructor1a@tetravate.local', 'Instructor@2026');
  orgToken = await login('admin1@tetravate.local', 'OrgAdmin@2026');
  lrnToken = await login('learner1a@tetravate.local', 'Learner@2026');
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

describe('Instructor Notification Center API', () => {
  it('rejects unauthenticated and non-instructor requests', async () => {
    const unauth = await fetch(`${baseUrl}/instructor/notifications`);
    assert.equal(unauth.status, 401);

    const orgRes = await fetch(`${baseUrl}/instructor/notifications`, {
      headers: { Authorization: `Bearer ${orgToken}` },
    });
    assert.equal(orgRes.status, 403);

    const lrnRes = await fetch(`${baseUrl}/instructor/notifications/unread-count`, {
      headers: { Authorization: `Bearer ${lrnToken}` },
    });
    assert.equal(lrnRes.status, 403);
  });

  it('validates notification IDs and handles missing IDs safely', async () => {
    const badId = await fetch(`${baseUrl}/instructor/notifications/not-a-uuid/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${instToken}` },
    });
    assert.equal(badId.status, 400);

    const missingId = await fetch(
      `${baseUrl}/instructor/notifications/00000000-0000-4000-8000-000000000099/read`,
      {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${instToken}` },
      }
    );
    assert.equal(missingId.status, 404);
  });

  it('loads synced notifications, unread count, filters, and supports mark-read & mark-all-read', async () => {
    const countRes = await fetch(`${baseUrl}/instructor/notifications/unread-count`, {
      headers: { Authorization: `Bearer ${instToken}` },
    });
    assert.equal(countRes.status, 200);
    const countBody = await countRes.json();
    assert.equal(countBody.success, true);
    assert.equal(typeof countBody.data.unreadCount, 'number');

    const listRes = await fetch(`${baseUrl}/instructor/notifications?page=1&limit=5`, {
      headers: { Authorization: `Bearer ${instToken}` },
    });
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.equal(listBody.success, true);
    assert.ok(Array.isArray(listBody.data.items));
    assert.equal(listBody.data.limit, 5);

    const firstUnread = listBody.data.items.find((n) => !n.isRead);
    if (firstUnread) {
      const readRes = await fetch(`${baseUrl}/instructor/notifications/${firstUnread.id}/read`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${instToken}` },
      });
      assert.equal(readRes.status, 200);
      const readBody = await readRes.json();
      assert.equal(readBody.data.notification.isRead, true);
    }

    const readAllRes = await fetch(`${baseUrl}/instructor/notifications/read-all`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${instToken}` },
    });
    assert.equal(readAllRes.status, 200);
    const readAllBody = await readAllRes.json();
    assert.equal(readAllBody.data.unreadCount, 0);
  });
});
