process.env.NODE_ENV = 'test';
// Small limit so the rate limiter can be tested without dozens of requests.
process.env.LOGIN_MAX_ATTEMPTS = '3';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const jwt = require('jsonwebtoken');

const { getDb } = require('../src/db/connection');
const { seedDatabase } = require('../src/db/seed');
const { createApp } = require('../src/app');

describe('Permissions, validation and failure cases', () => {
  let server;
  let baseUrl;
  let db;
  const tokens = {};

  // Small wrapper so each test reads as "who does what" instead of fetch boilerplate.
  async function call(method, path, { token, body, raw } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: raw !== undefined ? raw : body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null, headers: res.headers };
  }

  before(async () => {
    db = getDb(':memory:');
    seedDatabase(db);
    server = http.createServer(createApp(db));
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}/api`;

    for (const [key, email] of Object.entries({
      admin: 'admin@taskflow.local',
      manager: 'manager@taskflow.local',
      rohan: 'rohan@taskflow.local',
      neha: 'neha@taskflow.local',
    })) {
      const res = await call('POST', '/auth/login', {
        body: { email, password: 'DemoPass123!' },
      });
      assert.equal(res.status, 200);
      tokens[key] = res.body.token;
    }
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  });

  it('keeps a manager out of tasks in projects they do not own or belong to', async () => {
    // An admin-only project: the manager is neither owner nor member.
    const created = await call('POST', '/projects', {
      token: tokens.admin,
      body: { name: 'Admin Only Initiative' },
    });
    assert.equal(created.status, 201);
    const projectId = created.body.project.id;

    const adminTask = await call('POST', '/tasks', {
      token: tokens.admin,
      body: { project_id: projectId, title: 'Quarterly audit' },
    });
    assert.equal(adminTask.status, 201);
    const taskId = adminTask.body.task.id;

    const create = await call('POST', '/tasks', {
      token: tokens.manager,
      body: { project_id: projectId, title: 'Sneaky task' },
    });
    assert.equal(create.status, 403);

    const edit = await call('PATCH', `/tasks/${taskId}`, {
      token: tokens.manager,
      body: { title: 'Renamed by someone else' },
    });
    assert.equal(edit.status, 403);

    const remove = await call('DELETE', `/tasks/${taskId}`, { token: tokens.manager });
    assert.equal(remove.status, 403);

    // After being added to the project the same manager is allowed in.
    const add = await call('POST', `/projects/${projectId}/members`, {
      token: tokens.admin,
      body: { userId: 2 },
    });
    assert.equal(add.status, 201);
    const retry = await call('PATCH', `/tasks/${taskId}`, {
      token: tokens.manager,
      body: { title: 'Quarterly audit (updated)' },
    });
    assert.equal(retry.status, 200);
  });

  it('hides projects from team members who do not belong to them', async () => {
    const created = await call('POST', '/projects', {
      token: tokens.manager,
      body: { name: 'Private Roadmap' },
    });
    const projectId = created.body.project.id;

    const detail = await call('GET', `/projects/${projectId}`, { token: tokens.neha });
    assert.equal(detail.status, 403);

    const list = await call('GET', '/projects?limit=50', { token: tokens.neha });
    assert.ok(!list.body.projects.some((p) => p.id === projectId));
  });

  it('rejects bad tokens and malformed JSON', async () => {
    const garbage = await call('GET', '/auth/me', { token: 'not-a-real-token' });
    assert.equal(garbage.status, 401);

    const expired = jwt.sign({ sub: 1 }, 'test-only-jwt-secret-key', { expiresIn: -10 });
    const expiredRes = await call('GET', '/auth/me', { token: expired });
    assert.equal(expiredRes.status, 401);

    const badJson = await call('POST', '/auth/login', { raw: '{"email": ' });
    assert.equal(badJson.status, 400);
    assert.match(badJson.body.error, /not valid JSON/);
  });

  it('validates task input and ids', async () => {
    const res = await call('POST', '/tasks', {
      token: tokens.admin,
      body: { project_id: 1, title: 'x', priority: 'urgent', due_date: '31/12/2026' },
    });
    assert.equal(res.status, 400);
    assert.ok(res.body.details.title);
    assert.ok(res.body.details.priority);
    assert.ok(res.body.details.due_date);

    const badId = await call('GET', '/tasks/abc', { token: tokens.admin });
    assert.equal(badId.status, 400);

    const missingProject = await call('POST', '/tasks', {
      token: tokens.admin,
      body: { project_id: 99999, title: 'Orphan task' },
    });
    assert.equal(missingProject.status, 404);
  });

  it('treats % and _ in the search box as plain characters', async () => {
    const res = await call('GET', '/tasks?search=%25', { token: tokens.admin });
    assert.equal(res.status, 200);
    assert.equal(res.body.tasks.length, 0);
  });

  it('removes a project together with its tasks', async () => {
    const project = (
      await call('POST', '/projects', { token: tokens.manager, body: { name: 'Throwaway' } })
    ).body.project;
    const task = (
      await call('POST', '/tasks', {
        token: tokens.manager,
        body: { project_id: project.id, title: 'Temporary task' },
      })
    ).body.task;

    const del = await call('DELETE', `/projects/${project.id}`, { token: tokens.manager });
    assert.equal(del.status, 204);

    const gone = await call('GET', `/tasks/${task.id}`, { token: tokens.admin });
    assert.equal(gone.status, 404);
  });

  it('lets users update their own name and admins delete unused accounts', async () => {
    const rename = await call('PATCH', '/users/me', {
      token: tokens.rohan,
      body: { name: 'Rohan V.' },
    });
    assert.equal(rename.status, 200);
    assert.equal(rename.body.user.name, 'Rohan V.');

    const blank = await call('PATCH', '/users/me', { token: tokens.rohan, body: { name: ' ' } });
    assert.equal(blank.status, 400);

    const fresh = await call('POST', '/auth/register', {
      body: { name: 'Temp User', email: 'temp@taskflow.local', password: 'TempPass123!' },
    });
    const freshId = fresh.body.user.id;

    const notAdmin = await call('DELETE', `/users/${freshId}`, { token: tokens.manager });
    assert.equal(notAdmin.status, 403);

    const ownsProjects = await call('DELETE', '/users/2', { token: tokens.admin });
    assert.equal(ownsProjects.status, 409);

    const self = await call('DELETE', '/users/1', { token: tokens.admin });
    assert.equal(self.status, 400);

    const ok = await call('DELETE', `/users/${freshId}`, { token: tokens.admin });
    assert.equal(ok.status, 204);

    const lookup = await call('GET', `/users/${freshId}`, { token: tokens.admin });
    assert.equal(lookup.status, 404);
  });

  it('answers unknown API routes with a JSON 404', async () => {
    const res = await call('GET', '/does-not-exist', { token: tokens.admin });
    assert.equal(res.status, 404);
    assert.ok(res.body.error);
  });

  it('locks out repeated failed logins with 429', async () => {
    const attempt = () =>
      call('POST', '/auth/login', {
        body: { email: 'admin@taskflow.local', password: 'wrong-password' },
      });

    for (let i = 0; i < 3; i += 1) {
      assert.equal((await attempt()).status, 401);
    }
    const blocked = await attempt();
    assert.equal(blocked.status, 429);
    assert.ok(blocked.headers.get('retry-after'));
  });
});
