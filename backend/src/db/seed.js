const bcrypt = require('bcryptjs');
const { getDb } = require('./connection');
const { runMigrations } = require('./migrate');

/**
 * Seeds the database with demo users, projects, memberships, and tasks.
 * Safe to run multiple times (skips if users already exist).
 */
function seedDatabase(db = getDb()) {
  runMigrations(db);

  const existing = db.prepare('SELECT COUNT(*) AS count FROM users').get();
  if (existing.count > 0) {
    console.log('Database already seeded. Skipping.');
    return;
  }

  const demoPassword = process.env.DEMO_USER_PASSWORD || 'DemoPass123!';
  const passwordHash = bcrypt.hashSync(demoPassword, 10);

  const insertUser = db.prepare(
    'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
  );

  const adminId = insertUser.run('Aarav Mehta', 'admin@taskflow.local', passwordHash, 'admin').lastInsertRowid;
  const managerId = insertUser.run('Priya Sharma', 'manager@taskflow.local', passwordHash, 'manager').lastInsertRowid;
  const dev1Id = insertUser.run('Rohan Verma', 'rohan@taskflow.local', passwordHash, 'member').lastInsertRowid;
  const dev2Id = insertUser.run('Neha Kapoor', 'neha@taskflow.local', passwordHash, 'member').lastInsertRowid;

  const insertProject = db.prepare(
    'INSERT INTO projects (name, description, status, owner_id) VALUES (?, ?, ?, ?)'
  );

  const proj1 = insertProject.run(
    'Customer Portal v2',
    'Redesigning the self-service billing and support portal for enterprise clients.',
    'active',
    managerId
  ).lastInsertRowid;

  const proj2 = insertProject.run(
    'Internal API Gateway',
    'Consolidate auth, rate limiting, and audit logging across internal microservices.',
    'active',
    adminId
  ).lastInsertRowid;

  const proj3 = insertProject.run(
    'Q4 Onboarding Checklist',
    'Standardize developer environment setup scripts and documentation.',
    'completed',
    managerId
  ).lastInsertRowid;

  const insertMember = db.prepare(
    'INSERT OR IGNORE INTO project_members (project_id, user_id) VALUES (?, ?)'
  );

  for (const uid of [adminId, managerId, dev1Id, dev2Id]) {
    insertMember.run(proj1, uid);
  }
  for (const uid of [adminId, managerId, dev1Id]) {
    insertMember.run(proj2, uid);
  }
  for (const uid of [managerId, dev2Id]) {
    insertMember.run(proj3, uid);
  }

  const insertTask = db.prepare(`
    INSERT INTO tasks (project_id, title, description, status, priority, assignee_id, created_by, due_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertTask.run(
    proj1,
    'Implement invoice PDF download',
    'Add endpoint and UI button for downloading monthly GST invoices as PDF.',
    'in_progress',
    'high',
    dev1Id,
    managerId,
    '2026-12-28'
  );
  insertTask.run(
    proj1,
    'Audit mobile navigation drawer',
    'Verify keyboard focus trap and touch targets on 375px viewports.',
    'open',
    'medium',
    dev2Id,
    managerId,
    '2026-12-30'
  );
  insertTask.run(
    proj1,
    'Set up role-based route guards',
    'Prevent team members from accessing manager-only project settings.',
    'completed',
    'high',
    dev1Id,
    adminId,
    '2026-12-18'
  );
  insertTask.run(
    proj2,
    'Configure JWT expiry & refresh checks',
    'Ensure expired tokens return 401 with a clear error code.',
    'open',
    'high',
    dev1Id,
    adminId,
    '2026-12-26'
  );
  insertTask.run(
    proj2,
    'Add structured request logging',
    'Log method, path, status code, and latency without leaking secrets.',
    'in_progress',
    'medium',
    managerId,
    adminId,
    '2026-12-29'
  );
  insertTask.run(
    proj3,
    'Publish local setup guide',
    'Document Node.js version, environment variables, and database seeding.',
    'completed',
    'low',
    dev2Id,
    managerId,
    '2026-12-10'
  );

  console.log('Seed data inserted successfully.');
}

if (require.main === module) {
  seedDatabase();
}

module.exports = { seedDatabase };
