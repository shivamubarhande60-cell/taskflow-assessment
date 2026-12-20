const express = require('express');
const { getDb } = require('../db/connection');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/stats', (req, res, next) => {
  try {
    const db = req.app.locals.db || getDb();
    const isPrivileged = req.user.role === 'admin' || req.user.role === 'manager';

    let projectWhere = '';
    let taskWhere = '';
    const projectParams = [];
    const taskParams = [];

    if (!isPrivileged) {
      projectWhere = `
        WHERE (p.owner_id = ? OR EXISTS (
          SELECT 1 FROM project_members pm WHERE pm.project_id = p.id AND pm.user_id = ?
        ))
      `;
      projectParams.push(req.user.id, req.user.id);

      taskWhere = `
        WHERE (t.assignee_id = ? OR p.owner_id = ? OR EXISTS (
          SELECT 1 FROM project_members pm WHERE pm.project_id = p.id AND pm.user_id = ?
        ))
      `;
      taskParams.push(req.user.id, req.user.id, req.user.id);
    }

    const projectStats = db
      .prepare(
        `
        SELECT
          COUNT(*) AS totalProjects,
          SUM(CASE WHEN p.status = 'active' THEN 1 ELSE 0 END) AS activeProjects,
          SUM(CASE WHEN p.status = 'completed' THEN 1 ELSE 0 END) AS completedProjects
        FROM projects p
        ${projectWhere}
      `
      )
      .get(...projectParams);

    const taskStats = db
      .prepare(
        `
        SELECT
          COUNT(*) AS totalTasks,
          SUM(CASE WHEN t.status = 'open' THEN 1 ELSE 0 END) AS openTasks,
          SUM(CASE WHEN t.status = 'in_progress' THEN 1 ELSE 0 END) AS inProgressTasks,
          SUM(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END) AS completedTasks,
          SUM(CASE WHEN t.status != 'completed' AND t.due_date IS NOT NULL AND t.due_date < date('now') THEN 1 ELSE 0 END) AS overdueTasks
        FROM tasks t
        JOIN projects p ON p.id = t.project_id
        ${taskWhere}
      `
      )
      .get(...taskParams);

    const recentTasks = db
      .prepare(
        `
        SELECT
          t.id, t.title, t.status, t.priority, t.due_date, t.updated_at,
          t.project_id, p.name AS project_name,
          u.id AS assignee_id, u.name AS assignee_name
        FROM tasks t
        JOIN projects p ON p.id = t.project_id
        LEFT JOIN users u ON u.id = t.assignee_id
        ${taskWhere}
        ORDER BY t.updated_at DESC, t.id DESC
        LIMIT 6
      `
      )
      .all(...taskParams);

    res.json({
      counts: {
        totalProjects: projectStats.totalProjects || 0,
        activeProjects: projectStats.activeProjects || 0,
        completedProjects: projectStats.completedProjects || 0,
        totalTasks: taskStats.totalTasks || 0,
        openTasks: taskStats.openTasks || 0,
        inProgressTasks: taskStats.inProgressTasks || 0,
        completedTasks: taskStats.completedTasks || 0,
        overdueTasks: taskStats.overdueTasks || 0,
      },
      recentTasks,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
