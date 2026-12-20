process.env.NODE_ENV = 'test';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const { getDb } = require('../src/db/connection');
const { seedDatabase } = require('../src/db/seed');
const { createApp } = require('../src/app');

describe('TaskFlow REST API Integration Tests', () => {
  let server;
  let baseUrl;
  let db;

  let adminToken;
  let managerToken;
  let memberToken;
  let member2Token;

  before(async () => {
    db = getDb(':memory:');
    seedDatabase(db);
    const app = createApp(db);

    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}/api`;

    const login = async (email) => {
      const res = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'DemoPass123!' }),
      });
      const data = await res.json();
      assert.equal(res.status, 200);
      return data.token;
    };

    adminToken = await login('admin@taskflow.local');
    managerToken = await login('manager@taskflow.local');
    memberToken = await login('rohan@taskflow.local');
    member2Token = await login('neha@taskflow.local');
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  });

  it('returns health status', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
  });

  it('rejects unauthenticated access to protected routes', async () => {
    const res = await fetch(`${baseUrl}/projects`);
    assert.equal(res.status, 401);
  });

  it('validates registration input and prevents duplicate emails', async () => {
    const badRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', email: 'not-an-email', password: '123' }),
    });
    assert.equal(badRes.status, 400);
    const badBody = await badRes.json();
    assert.ok(badBody.details.name);
    assert.ok(badBody.details.email);
    assert.ok(badBody.details.password);

    const dupRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Duplicate User',
        email: 'admin@taskflow.local',
        password: 'ValidPassword1!',
      }),
    });
    assert.equal(dupRes.status, 409);

    const elevatedRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Kiran Desai',
        email: 'kiran-admin@taskflow.local',
        password: 'ValidPassword1!',
        role: 'admin',
      }),
    });
    assert.equal(elevatedRes.status, 403);

    const okRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Kiran Desai',
        email: 'kiran@taskflow.local',
        password: 'ValidPassword1!',
      }),
    });
    assert.equal(okRes.status, 201);
    const okBody = await okRes.json();
    assert.equal(okBody.user.role, 'member');
    assert.ok(okBody.token);
  });

  it('rejects invalid login credentials', async () => {
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@taskflow.local', password: 'WrongPassword' }),
    });
    assert.equal(res.status, 401);
  });

  it('enforces role-based permissions on projects and tasks', async () => {
    // Member cannot create a project
    const memberCreateProj = await fetch(`${baseUrl}/projects`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${memberToken}`,
      },
      body: JSON.stringify({ name: 'Unauthorized Project' }),
    });
    assert.equal(memberCreateProj.status, 403);

    // Manager creates a project
    const mgrCreateProj = await fetch(`${baseUrl}/projects`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${managerToken}`,
      },
      body: JSON.stringify({
        name: 'Mobile Checkout Flow',
        description: 'Improve checkout speed on mobile devices.',
        status: 'active',
      }),
    });
    assert.equal(mgrCreateProj.status, 201);
    const { project } = await mgrCreateProj.json();

    // Manager creates a task assigned to Rohan (user id 3)
    const createTaskRes = await fetch(`${baseUrl}/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${managerToken}`,
      },
      body: JSON.stringify({
        project_id: project.id,
        title: 'Optimize payment sheet',
        priority: 'high',
        status: 'open',
        assignee_id: 3,
      }),
    });
    assert.equal(createTaskRes.status, 201);
    const { task } = await createTaskRes.json();

    // Assignee (Rohan) can update status
    const memberStatusRes = await fetch(`${baseUrl}/tasks/${task.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${memberToken}`,
      },
      body: JSON.stringify({ status: 'in_progress' }),
    });
    assert.equal(memberStatusRes.status, 200);
    const updatedBody = await memberStatusRes.json();
    assert.equal(updatedBody.task.status, 'in_progress');

    // Assignee cannot change title
    const memberTitleRes = await fetch(`${baseUrl}/tasks/${task.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${memberToken}`,
      },
      body: JSON.stringify({ title: 'Hacked title' }),
    });
    assert.equal(memberTitleRes.status, 403);

    // Another member (Neha) cannot update Rohan's task
    const otherMemberRes = await fetch(`${baseUrl}/tasks/${task.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${member2Token}`,
      },
      body: JSON.stringify({ status: 'completed' }),
    });
    assert.equal(otherMemberRes.status, 403);

    // Member cannot delete a task
    const memberDeleteRes = await fetch(`${baseUrl}/tasks/${task.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${memberToken}` },
    });
    assert.equal(memberDeleteRes.status, 403);
  });

  it('returns 404 for missing projects and tasks', async () => {
    const projRes = await fetch(`${baseUrl}/projects/99999`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(projRes.status, 404);

    const taskRes = await fetch(`${baseUrl}/tasks/99999`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(taskRes.status, 404);
  });

  it('supports search, filtering, and pagination on tasks', async () => {
    const res = await fetch(`${baseUrl}/tasks?status=open&page=1&limit=2`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(Array.isArray(body.tasks));
    assert.ok(body.tasks.length <= 2);
    assert.ok(body.tasks.every((t) => t.status === 'open'));
    assert.equal(body.pagination.limit, 2);
  });

  it('returns accurate dashboard counts and allows admin role updates', async () => {
    const dashRes = await fetch(`${baseUrl}/dashboard/stats`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(dashRes.status, 200);
    const dash = await dashRes.json();
    assert.ok(dash.counts.totalProjects >= 3);
    assert.ok(dash.counts.totalTasks >= 6);

    // Non-admin cannot change user roles
    const nonAdminRole = await fetch(`${baseUrl}/users/4/role`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${managerToken}`,
      },
      body: JSON.stringify({ role: 'manager' }),
    });
    assert.equal(nonAdminRole.status, 403);

    // Admin can promote member to manager
    const adminRole = await fetch(`${baseUrl}/users/4/role`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ role: 'manager' }),
    });
    assert.equal(adminRole.status, 200);
    const roleBody = await adminRole.json();
    assert.equal(roleBody.user.role, 'manager');
  });
});
