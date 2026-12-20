const express = require('express');
const { getDb } = require('../db/connection');
const { requireAuth, requireRole } = require('../middleware/auth');
const { HttpError } = require('../middleware/errorHandler');
const { isOneOf, parsePositiveInt } = require('../utils/validate');

const router = express.Router();
const VALID_ROLES = ['admin', 'manager', 'member'];

router.use(requireAuth);

router.get('/', (req, res, next) => {
  try {
    const db = req.app.locals.db || getDb();
    const users = db
      .prepare('SELECT id, name, email, role, created_at FROM users ORDER BY name ASC')
      .all();
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/role', requireRole('admin'), (req, res, next) => {
  try {
    const userId = parsePositiveInt(req.params.id);
    if (!userId) {
      throw new HttpError(400, 'Invalid user ID.');
    }

    const { role } = req.body || {};
    if (!isOneOf(role, VALID_ROLES)) {
      throw new HttpError(400, 'Validation failed.', {
        role: `Role must be one of: ${VALID_ROLES.join(', ')}.`,
      });
    }

    const db = req.app.locals.db || getDb();
    const target = db
      .prepare('SELECT id, name, email, role FROM users WHERE id = ?')
      .get(userId);

    if (!target) {
      throw new HttpError(404, 'User not found.');
    }

    if (target.id === req.user.id && role !== 'admin') {
      const adminCount = db
        .prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'admin'")
        .get().count;
      if (adminCount <= 1) {
        throw new HttpError(400, 'Cannot demote the last remaining administrator.');
      }
    }

    db.prepare("UPDATE users SET role = ?, updated_at = datetime('now') WHERE id = ?").run(
      role,
      userId
    );

    const updated = db
      .prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?')
      .get(userId);

    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
