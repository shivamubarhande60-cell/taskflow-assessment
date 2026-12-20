const express = require('express');
const bcrypt = require('bcryptjs');
const { getDb } = require('../db/connection');
const { requireAuth, requireRole } = require('../middleware/auth');
const { HttpError } = require('../middleware/errorHandler');
const {
  isNonEmptyString,
  isValidEmail,
  isOneOf,
  parsePositiveInt,
} = require('../utils/validate');

const router = express.Router();
const VALID_ROLES = ['admin', 'manager', 'member'];

router.use(requireAuth);

router.post('/', requireRole('admin'), (req, res, next) => {
  try {
    const { name, email, password, role } = req.body || {};
    const details = {};

    if (!isNonEmptyString(name, 2, 100)) {
      details.name = 'Name must be between 2 and 100 characters.';
    }
    if (!isValidEmail(email)) {
      details.email = 'Please provide a valid email address.';
    }
    if (typeof password !== 'string' || password.length < 8) {
      details.password = 'Password must be at least 8 characters long.';
    }
    if (!isOneOf(role, VALID_ROLES)) {
      details.role = `Role must be one of: ${VALID_ROLES.join(', ')}.`;
    }
    if (Object.keys(details).length > 0) {
      throw new HttpError(400, 'Validation failed.', details);
    }

    const db = req.app.locals.db || getDb();
    const normalizedEmail = email.trim().toLowerCase();
    const existing = db
      .prepare('SELECT id FROM users WHERE email = ?')
      .get(normalizedEmail);
    if (existing) {
      throw new HttpError(409, 'An account with this email already exists.');
    }

    const passwordHash = bcrypt.hashSync(password, 10);
    const result = db
      .prepare(
        'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
      )
      .run(name.trim(), normalizedEmail, passwordHash, role);
    const user = db
      .prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?')
      .get(result.lastInsertRowid);

    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
});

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

// Lets a signed-in user change their own display name.
router.patch('/me', (req, res, next) => {
  try {
    const { name } = req.body || {};
    if (!isNonEmptyString(name, 2, 100)) {
      throw new HttpError(400, 'Validation failed.', {
        name: 'Name must be between 2 and 100 characters.',
      });
    }

    const db = req.app.locals.db || getDb();
    db.prepare("UPDATE users SET name = ?, updated_at = datetime('now') WHERE id = ?").run(
      name.trim(),
      req.user.id
    );
    const user = db
      .prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?')
      .get(req.user.id);

    res.json({ user });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', (req, res, next) => {
  try {
    const userId = parsePositiveInt(req.params.id);
    if (!userId) {
      throw new HttpError(400, 'Invalid user ID.');
    }

    const db = req.app.locals.db || getDb();
    const user = db
      .prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?')
      .get(userId);
    if (!user) {
      throw new HttpError(404, 'User not found.');
    }

    res.json({ user });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireRole('admin'), (req, res, next) => {
  try {
    const userId = parsePositiveInt(req.params.id);
    if (!userId) {
      throw new HttpError(400, 'Invalid user ID.');
    }
    if (userId === req.user.id) {
      throw new HttpError(400, 'You cannot delete your own account.');
    }

    const db = req.app.locals.db || getDb();
    const target = db.prepare('SELECT id FROM users WHERE id = ?').get(userId);
    if (!target) {
      throw new HttpError(404, 'User not found.');
    }

    // projects.owner_id and tasks.created_by are RESTRICT foreign keys, so check
    // first and give a readable message instead of a database error.
    const owned = db.prepare('SELECT COUNT(*) AS n FROM projects WHERE owner_id = ?').get(userId).n;
    const created = db.prepare('SELECT COUNT(*) AS n FROM tasks WHERE created_by = ?').get(userId).n;
    if (owned > 0 || created > 0) {
      throw new HttpError(
        409,
        'This user still owns projects or created tasks. Reassign or remove them first.'
      );
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(userId);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
