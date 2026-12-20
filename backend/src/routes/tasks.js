const express = require('express');
const { getDb } = require('../db/connection');
const { requireAuth, requireRole } = require('../middleware/auth');
const { HttpError } = require('../middleware/errorHandler');
const {
  isNonEmptyString,
  isOneOf,
  isValidDateString,
  parsePositiveInt,
  likePattern,
} = require('../utils/validate');
const { canManageTasks } = require('../utils/access');

const router = express.Router();
const VALID_STATUSES = ['open', 'in_progress', 'completed'];
const VALID_PRIORITIES = ['low', 'medium', 'high'];
const SORT_COLUMNS = {
  created_at: 't.created_at',
  updated_at: 't.updated_at',
  due_date: 't.due_date',
  priority: "CASE t.priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END",
  status: 't.status',
  title: 't.title',
};

router.use(requireAuth);

// One task with project, assignee and creator names, or undefined if missing.
function findTaskDetail(db, taskId) {
  return db
    .prepare(
      `SELECT
         t.*,
         p.name AS project_name,
         assignee.name AS assignee_name,
         assignee.email AS assignee_email,
         creator.name AS creator_name
       FROM tasks t
       JOIN projects p ON p.id = t.project_id
       LEFT JOIN users assignee ON assignee.id = t.assignee_id
       JOIN users creator ON creator.id = t.created_by
       WHERE t.id = ?`
    )
    .get(taskId);
}

function addAssigneeToProject(db, projectId, userId) {
  db.prepare('INSERT OR IGNORE INTO project_members (project_id, user_id) VALUES (?, ?)').run(
    projectId,
    userId
  );
}

function canViewTask(db, user, task) {
  if (user.role === 'admin' || user.role === 'manager') return true;
  if (task.assignee_id === user.id || task.created_by === user.id) return true;
  const member = db
    .prepare('SELECT 1 FROM project_members WHERE project_id = ? AND user_id = ?')
    .get(task.project_id, user.id);
  return Boolean(member);
}

router.get('/', (req, res, next) => {
  try {
    const db = req.app.locals.db || getDb();
    const {
      search = '',
      status = '',
      priority = '',
      projectId = '',
      assigneeId = '',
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
      conditions.push(`(
        t.assignee_id = ?
        OR p.owner_id = ?
        OR EXISTS (SELECT 1 FROM project_members pm WHERE pm.project_id = t.project_id AND pm.user_id = ?)
      )`);
      params.push(req.user.id, req.user.id, req.user.id);
    }

    if (typeof search === 'string' && search.trim()) {
      conditions.push("(t.title LIKE ? ESCAPE '\\' OR t.description LIKE ? ESCAPE '\\')");
      const pattern = likePattern(search);
      params.push(pattern, pattern);
    }

    if (status && isOneOf(status, VALID_STATUSES)) {
      conditions.push('t.status = ?');
      params.push(status);
    }

    if (priority && isOneOf(priority, VALID_PRIORITIES)) {
      conditions.push('t.priority = ?');
      params.push(priority);
    }

    if (projectId) {
      const pid = parsePositiveInt(projectId);
      if (pid) {
        conditions.push('t.project_id = ?');
        params.push(pid);
      }
    }

    if (assigneeId) {
      if (assigneeId === 'unassigned') {
        conditions.push('t.assignee_id IS NULL');
      } else {
        const aid = parsePositiveInt(assigneeId);
        if (aid) {
          conditions.push('t.assignee_id = ?');
          params.push(aid);
        }
      }
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRow = db
      .prepare(
        `
        SELECT COUNT(*) AS total
        FROM tasks t
        JOIN projects p ON p.id = t.project_id
        ${whereClause}
      `
      )
      .get(...params);

    const tasks = db
      .prepare(
        `
        SELECT
          t.*,
          p.name AS project_name,
          assignee.name AS assignee_name,
          assignee.email AS assignee_email,
          creator.name AS creator_name
        FROM tasks t
        JOIN projects p ON p.id = t.project_id
        LEFT JOIN users assignee ON assignee.id = t.assignee_id
        JOIN users creator ON creator.id = t.created_by
        ${whereClause}
        ORDER BY ${sortCol} ${sortDir}, t.id DESC
        LIMIT ? OFFSET ?
      `
      )
      .all(...params, limitNum, offset);

    res.json({
      tasks,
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
    const taskId = parsePositiveInt(req.params.id);
    if (!taskId) {
      throw new HttpError(400, 'Invalid task ID.');
    }

    const db = req.app.locals.db || getDb();
    const task = findTaskDetail(db, taskId);

    if (!task) {
      throw new HttpError(404, 'Task not found.');
    }

    if (!canViewTask(db, req.user, task)) {
      throw new HttpError(403, 'You do not have access to this task.');
    }

    res.json({ task });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireRole('admin', 'manager'), (req, res, next) => {
  try {
    const {
      project_id,
      title,
      description = '',
      status = 'open',
      priority = 'medium',
      assignee_id = null,
      due_date = null,
    } = req.body || {};

    const details = {};
    const parsedProjectId = parsePositiveInt(project_id);
    if (!parsedProjectId) {
      details.project_id = 'A valid project is required.';
    }
    if (!isNonEmptyString(title, 2, 160)) {
      details.title = 'Task title must be between 2 and 160 characters.';
    }
    if (typeof description !== 'string' || description.length > 2000) {
      details.description = 'Description cannot exceed 2000 characters.';
    }
    if (!isOneOf(status, VALID_STATUSES)) {
      details.status = `Status must be one of: ${VALID_STATUSES.join(', ')}.`;
    }
    if (!isOneOf(priority, VALID_PRIORITIES)) {
      details.priority = `Priority must be one of: ${VALID_PRIORITIES.join(', ')}.`;
    }
    if (!isValidDateString(due_date)) {
      details.due_date = 'Due date must be in YYYY-MM-DD format.';
    }

    const parsedAssigneeId =
      assignee_id === null || assignee_id === '' || assignee_id === undefined
        ? null
        : parsePositiveInt(assignee_id);
    if (
      assignee_id !== null &&
      assignee_id !== '' &&
      assignee_id !== undefined &&
      !parsedAssigneeId
    ) {
      details.assignee_id = 'Invalid assignee ID.';
    }

    if (Object.keys(details).length > 0) {
      throw new HttpError(400, 'Validation failed.', details);
    }

    const db = req.app.locals.db || getDb();
    const project = db.prepare('SELECT id, owner_id FROM projects WHERE id = ?').get(parsedProjectId);
    if (!project) {
      throw new HttpError(404, 'Selected project not found.');
    }
    if (!canManageTasks(db, req.user, project)) {
      throw new HttpError(403, 'You can only add tasks to projects you own or belong to.');
    }

    if (parsedAssigneeId) {
      const assignee = db.prepare('SELECT id FROM users WHERE id = ?').get(parsedAssigneeId);
      if (!assignee) {
        throw new HttpError(404, 'Selected assignee not found.');
      }
      // An assignee has to be able to see the project, so make them a member.
      addAssigneeToProject(db, parsedProjectId, parsedAssigneeId);
    }

    const result = db
      .prepare(
        `
        INSERT INTO tasks (project_id, title, description, status, priority, assignee_id, created_by, due_date)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `
      )
      .run(
        parsedProjectId,
        title.trim(),
        description.trim(),
        status,
        priority,
        parsedAssigneeId,
        req.user.id,
        due_date || null
      );

    const created = findTaskDetail(db, result.lastInsertRowid);

    res.status(201).json({ task: created });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', (req, res, next) => {
  try {
    const taskId = parsePositiveInt(req.params.id);
    if (!taskId) {
      throw new HttpError(400, 'Invalid task ID.');
    }

    const db = req.app.locals.db || getDb();
    const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
    if (!existing) {
      throw new HttpError(404, 'Task not found.');
    }

    const isPrivileged = req.user.role === 'admin' || req.user.role === 'manager';
    const body = req.body || {};

    if (isPrivileged) {
      const project = db
        .prepare('SELECT id, owner_id FROM projects WHERE id = ?')
        .get(existing.project_id);
      if (!canManageTasks(db, req.user, project)) {
        throw new HttpError(403, 'You can only edit tasks in projects you own or belong to.');
      }
    } else {
      if (existing.assignee_id !== req.user.id) {
        throw new HttpError(403, 'You can only update status on tasks assigned to you.');
      }
      const forbiddenKeys = Object.keys(body).filter((k) => k !== 'status');
      if (forbiddenKeys.length > 0) {
        throw new HttpError(403, 'Team members can only update task status.');
      }
    }

    const nextTitle = body.title !== undefined ? body.title : existing.title;
    const nextDescription =
      body.description !== undefined ? body.description : existing.description;
    const nextStatus = body.status !== undefined ? body.status : existing.status;
    const nextPriority = body.priority !== undefined ? body.priority : existing.priority;
    const nextDueDate = body.due_date !== undefined ? body.due_date || null : existing.due_date;

    let nextAssigneeId = existing.assignee_id;
    if (body.assignee_id !== undefined) {
      nextAssigneeId =
        body.assignee_id === null || body.assignee_id === ''
          ? null
          : parsePositiveInt(body.assignee_id);
      if (body.assignee_id !== null && body.assignee_id !== '' && !nextAssigneeId) {
        throw new HttpError(400, 'Validation failed.', { assignee_id: 'Invalid assignee ID.' });
      }
    }

    const details = {};
    if (!isNonEmptyString(nextTitle, 2, 160)) {
      details.title = 'Task title must be between 2 and 160 characters.';
    }
    if (typeof nextDescription !== 'string' || nextDescription.length > 2000) {
      details.description = 'Description cannot exceed 2000 characters.';
    }
    if (!isOneOf(nextStatus, VALID_STATUSES)) {
      details.status = `Status must be one of: ${VALID_STATUSES.join(', ')}.`;
    }
    if (!isOneOf(nextPriority, VALID_PRIORITIES)) {
      details.priority = `Priority must be one of: ${VALID_PRIORITIES.join(', ')}.`;
    }
    if (!isValidDateString(nextDueDate)) {
      details.due_date = 'Due date must be in YYYY-MM-DD format.';
    }

    if (Object.keys(details).length > 0) {
      throw new HttpError(400, 'Validation failed.', details);
    }

    if (nextAssigneeId) {
      const assignee = db.prepare('SELECT id FROM users WHERE id = ?').get(nextAssigneeId);
      if (!assignee) {
        throw new HttpError(404, 'Selected assignee not found.');
      }
      addAssigneeToProject(db, existing.project_id, nextAssigneeId);
    }

    db.prepare(
      `
      UPDATE tasks
      SET title = ?, description = ?, status = ?, priority = ?, assignee_id = ?, due_date = ?, updated_at = datetime('now')
      WHERE id = ?
    `
    ).run(
      nextTitle.trim(),
      nextDescription.trim(),
      nextStatus,
      nextPriority,
      nextAssigneeId,
      nextDueDate,
      taskId
    );

    const updated = findTaskDetail(db, taskId);

    res.json({ task: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireRole('admin', 'manager'), (req, res, next) => {
  try {
    const taskId = parsePositiveInt(req.params.id);
    if (!taskId) {
      throw new HttpError(400, 'Invalid task ID.');
    }

    const db = req.app.locals.db || getDb();
    const existing = db.prepare('SELECT id, project_id FROM tasks WHERE id = ?').get(taskId);
    if (!existing) {
      throw new HttpError(404, 'Task not found.');
    }

    const project = db
      .prepare('SELECT id, owner_id FROM projects WHERE id = ?')
      .get(existing.project_id);
    if (!canManageTasks(db, req.user, project)) {
      throw new HttpError(403, 'You can only delete tasks in projects you own or belong to.');
    }

    db.prepare('DELETE FROM tasks WHERE id = ?').run(taskId);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
