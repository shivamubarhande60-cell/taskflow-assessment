const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { getDb } = require('../db/connection');
const { requireAuth } = require('../middleware/auth');
const { HttpError } = require('../middleware/errorHandler');
const { createRateLimiter } = require('../middleware/rateLimit');
const { isNonEmptyString, isValidEmail, isOneOf } = require('../utils/validate');

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

// Each app gets its own router (and its own rate limit counters), which keeps
// tests independent of each other.
function createAuthRouter() {
  const router = express.Router();
  const limiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: env.loginMaxAttempts,
    message: 'Too many failed login attempts. Please wait a few minutes and try again.',
  });

  router.post('/register', (req, res, next) => {
    try {
      const { name, email, password, inviteCode } = req.body || {};
      const role = req.body?.role ?? 'member';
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
      if (!isOneOf(role, ['member', 'manager', 'admin'])) {
        details.role = 'Role must be member, manager, or admin.';
      }

      if (Object.keys(details).length > 0) {
        throw new HttpError(400, 'Validation failed.', details);
      }

      const requiredInviteCode =
        role === 'manager'
          ? env.managerSignupCode
          : role === 'admin'
          ? env.adminSignupCode
          : '';
      if (role !== 'member' && (!requiredInviteCode || inviteCode !== requiredInviteCode)) {
        throw new HttpError(403, 'A valid invitation code is required for this role.');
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
      // New self-registrations always start as 'member' to prevent privilege escalation.
      const result = db
        .prepare(
          'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
        )
        .run(name.trim(), normalizedEmail, passwordHash, role);

      const user = db
        .prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?')
        .get(result.lastInsertRowid);

      const token = signToken(user);
      res.status(201).json({ token, user });
    } catch (err) {
      next(err);
    }
  });

  router.post('/login', limiter.check, (req, res, next) => {
    try {
      const { email, password } = req.body || {};
      const details = {};

      if (!isValidEmail(email)) {
        details.email = 'Please provide a valid email address.';
      }
      if (typeof password !== 'string' || password.length === 0) {
        details.password = 'Password is required.';
      }

      if (Object.keys(details).length > 0) {
        throw new HttpError(400, 'Validation failed.', details);
      }

      const db = req.app.locals.db || getDb();
      const normalizedEmail = email.trim().toLowerCase();
      const record = db
        .prepare('SELECT id, name, email, role, password_hash, created_at FROM users WHERE email = ?')
        .get(normalizedEmail);

      if (!record || !bcrypt.compareSync(password, record.password_hash)) {
        limiter.recordFailure(req);
        throw new HttpError(401, 'Invalid email or password.');
      }
      limiter.reset(req);

      const user = {
        id: record.id,
        name: record.name,
        email: record.email,
        role: record.role,
        created_at: record.created_at,
      };

      const token = signToken(user);
      res.json({ token, user });
    } catch (err) {
      next(err);
    }
  });

  router.get('/me', requireAuth, (req, res) => {
    res.json({ user: req.user });
  });

  return router;
}

module.exports = createAuthRouter;
