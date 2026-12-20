const express = require('express');
const { getDb } = require('../db/connection');
const { requireAuth, requireRole } = require('../middleware/auth');
const { HttpError } = require('../middleware/errorHandler');
const { isNonEmptyString, isOneOf, parsePositiveInt } = require('../utils/validate');

const router = express.Router();
const VALID_STATUSES = ['active', 'on_hold', 'completed', 'archived'];
const SORT_COLUMNS = {
  created_at: 'p.created_at',
  updated_at: 'p.updated_at',
  name: 'p.name',
  status: 'p.status',
};

router.use(requireAuth);

function canAccessProject(db, user, project) {
  if (user.role === 'admin' || user.role === 'manager') return true;
  if (project.owner_id === user.id) return true;
  const membership = db
    .prepare('SELECT 1 FROM project_members WHERE project_id = ? AND user_id = ?')
    .get(project.id, user.id);
  return Boolean(membership);
}

function canManageProject(user, project) {
  if (user.role === 'admin') return true;
  return user.role === 'manager' && project.owner_id === user.id;
}

router.get('/', (req, res, next) => {
  try {
    const db = req.app.locals.db || getDb();
    const {
      search = '',
      status = '',
      sort = 'updated_at',
      order = 'desc',
      page = '1',
      limit = '10',
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const offset = (pageNum - 1) * limitNum;

    const sortCol = SORT_COLUMNS[sort] || SORT_COLUMNS.updated_at;
    const sortDir = String(order).toLowerCase() === 'asc' ? 'ASC' : 'DESC';

    const conditions = [];
    const params = [];

    if (req.user.role === 'member') {
      conditions.push(
        '(p.owner_id = ? OR EXISTS (SELECT 1 FROM project_members pm WHERE pm.project_id = p.id AND pm.user_id = ?))'
      );
      params.push(req.user.id, req.user.id);
    }

    if (typeof search === 'string' && search.trim()) {
      conditions.push('(p.name LIKE ? OR p.description LIKE ?)');
      const pattern = `%${search.trim()}%`;
      params.push(pattern, pattern);
    }

    if (status && isOneOf(status, VALID_STATUSES)) {
      conditions.push('p.status = ?');
      params.push(status);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRow = db
      .prepare(`SELECT COUNT(*) AS total FROM projects p ${whereClause}`)
      .get(...params);

    const projects = db
      .prepare(
        `
        SELECT
          p.id, p.name, p.description, p.status, p.owner_id,
          u.name AS owner_name,
          p.created_at, p.updated_at,
          (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) AS task_count,
          (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'completed') AS completed_task_count,
          (SELECT COUNT(*) FROM project_members pm WHERE pm.project_id = p.id) AS member_count
        FROM projects p
        JOIN users u ON u.id = p.owner_id
        ${whereClause}
        ORDER BY ${sortCol} ${sortDir}, p.id DESC
        LIMIT ? OFFSET ?
      `
      )
      .all(...params, limitNum, offset);

    res.json({
      projects,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: countRow.total,
        totalPages: Math.max(1, Math.ceil(countRow.total / limitNum)),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', (req, res, next) => {
  try {
    const projectId = parsePositiveInt(req.params.id);
    if (!projectId) {
      throw new HttpError(400, 'Invalid project ID.');
    }

    const db = req.app.locals.db || getDb();
    const project = db
      .prepare(
        `
        SELECT p.*, u.name AS owner_name, u.email AS owner_email
        FROM projects p
        JOIN users u ON u.id = p.owner_id
        WHERE p.id = ?
      `
      )
      .get(projectId);

    if (!project) {
      throw new HttpError(404, 'Project not found.');
    }

    if (!canAccessProject(db, req.user, project)) {
      throw new HttpError(403, 'You do not have access to this project.');
    }

    const members = db
      .prepare(
        `
        SELECT u.id, u.name, u.email, u.role, pm.added_at
        FROM project_members pm
        JOIN users u ON u.id = pm.user_id
        WHERE pm.project_id = ?
        ORDER BY u.name ASC
      `
      )
      .all(projectId);

    res.json({ project, members });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireRole('admin', 'manager'), (req, res, next) => {
  try {
    const { name, description = '', status = 'active' } = req.body || {};
    const details = {};

    if (!isNonEmptyString(name, 2, 120)) {
      details.name = 'Project name must be between 2 and 120 characters.';
    }
    if (typeof description !== 'string' || description.length > 2000) {
      details.description = 'Description cannot exceed 2000 characters.';
    }
    if (!isOneOf(status, VALID_STATUSES)) {
      details.status = `Status must be one of: ${VALID_STATUSES.join(', ')}.`;
    }

    if (Object.keys(details).length > 0) {
      throw new HttpError(400, 'Validation failed.', details);
    }

    const db = req.app.locals.db || getDb();
    const result = db
      .prepare(
        'INSERT INTO projects (name, description, status, owner_id) VALUES (?, ?, ?, ?)'
      )
      .run(name.trim(), description.trim(), status, req.user.id);

    const projectId = result.lastInsertRowid;
    db.prepare('INSERT OR IGNORE INTO project_members (project_id, user_id) VALUES (?, ?)').run(
      projectId,
      req.user.id
    );

    const project = db
      .prepare(
        `
        SELECT p.*, u.name AS owner_name
        FROM projects p
        JOIN users u ON u.id = p.owner_id
        WHERE p.id = ?
      `
      )
      .get(projectId);

    res.status(201).json({ project });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireRole('admin', 'manager'), (req, res, next) => {
  try {
    const projectId = parsePositiveInt(req.params.id);
    if (!projectId) {
      throw new HttpError(400, 'Invalid project ID.');
    }

    const db = req.app.locals.db || getDb();
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
    if (!project) {
      throw new HttpError(404, 'Project not found.');
    }

    if (!canManageProject(req.user, project)) {
      throw new HttpError(403, 'Only an administrator or the project owner can update this project.');
    }

    const { name, description, status } = req.body || {};
    const details = {};

    const nextName = name !== undefined ? name : project.name;
    const nextDescription = description !== undefined ? description : project.description;
    const nextStatus = status !== undefined ? status : project.status;

    if (!isNonEmptyString(nextName, 2, 120)) {
      details.name = 'Project name must be between 2 and 120 characters.';
    }
    if (typeof nextDescription !== 'string' || nextDescription.length > 2000) {
      details.description = 'Description cannot exceed 2000 characters.';
    }
    if (!isOneOf(nextStatus, VALID_STATUSES)) {
      details.status = `Status must be one of: ${VALID_STATUSES.join(', ')}.`;
    }

    if (Object.keys(details).length > 0) {
      throw new HttpError(400, 'Validation failed.', details);
    }

    db.prepare(
      `
      UPDATE projects
      SET name = ?, description = ?, status = ?, updated_at = datetime('now')
      WHERE id = ?
    `
    ).run(nextName.trim(), nextDescription.trim(), nextStatus, projectId);

    const updated = db
      .prepare(
        `
        SELECT p.*, u.name AS owner_name
        FROM projects p
        JOIN users u ON u.id = p.owner_id
        WHERE p.id = ?
      `
      )
      .get(projectId);

    res.json({ project: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireRole('admin', 'manager'), (req, res, next) => {
  try {
    const projectId = parsePositiveInt(req.params.id);
    if (!projectId) {
      throw new HttpError(400, 'Invalid project ID.');
    }

    const db = req.app.locals.db || getDb();
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
    if (!project) {
      throw new HttpError(404, 'Project not found.');
    }

    if (!canManageProject(req.user, project)) {
      throw new HttpError(403, 'Only an administrator or the project owner can delete this project.');
    }

    db.prepare('DELETE FROM projects WHERE id = ?').run(projectId);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

router.post('/:id/members', requireRole('admin', 'manager'), (req, res, next) => {
  try {
    const projectId = parsePositiveInt(req.params.id);
    const userId = parsePositiveInt(req.body?.userId);
    if (!projectId || !userId) {
      throw new HttpError(400, 'Valid project ID and userId are required.');
    }

    const db = req.app.locals.db || getDb();
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
    if (!project) {
      throw new HttpError(404, 'Project not found.');
    }
    if (!canManageProject(req.user, project)) {
      throw new HttpError(403, 'You do not have permission to manage members for this project.');
    }

    const user = db.prepare('SELECT id FROM users WHERE id = ?').get(userId);
    if (!user) {
      throw new HttpError(404, 'User not found.');
    }

    db.prepare('INSERT OR IGNORE INTO project_members (project_id, user_id) VALUES (?, ?)').run(
      projectId,
      userId
    );

    const members = db
      .prepare(
        `
        SELECT u.id, u.name, u.email, u.role, pm.added_at
        FROM project_members pm
        JOIN users u ON u.id = pm.user_id
        WHERE pm.project_id = ?
        ORDER BY u.name ASC
      `
      )
      .all(projectId);

    res.status(201).json({ members });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id/members/:userId', requireRole('admin', 'manager'), (req, res, next) => {
  try {
    const projectId = parsePositiveInt(req.params.id);
    const userId = parsePositiveInt(req.params.userId);
    if (!projectId || !userId) {
      throw new HttpError(400, 'Invalid project ID or user ID.');
    }

    const db = req.app.locals.db || getDb();
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
    if (!project) {
      throw new HttpError(404, 'Project not found.');
    }
    if (!canManageProject(req.user, project)) {
      throw new HttpError(403, 'You do not have permission to manage members for this project.');
    }
    if (project.owner_id === userId) {
      throw new HttpError(400, 'Cannot remove the project owner from project members.');
    }

    db.prepare('DELETE FROM project_members WHERE project_id = ? AND user_id = ?').run(
      projectId,
      userId
    );
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
