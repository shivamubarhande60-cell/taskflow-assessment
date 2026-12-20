const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const { getDb } = require('./db/connection');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const createAuthRouter = require('./routes/auth');
const userRoutes = require('./routes/users');
const projectRoutes = require('./routes/projects');
const taskRoutes = require('./routes/tasks');
const dashboardRoutes = require('./routes/dashboard');

function createApp(customDb = null) {
  const app = express();
  app.locals.db = customDb || getDb();

  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
    });
    next();
  });

  app.use(
    cors({
      origin: env.clientOrigin,
      credentials: false,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', createAuthRouter());
  app.use('/api/users', userRoutes);
  app.use('/api/projects', projectRoutes);
  app.use('/api/tasks', taskRoutes);
  app.use('/api/dashboard', dashboardRoutes);

  // In production the API also serves the built React app, so the whole project
  // can be hosted as a single Node service.
  const distDir = path.resolve(__dirname, '../../frontend/dist');
  if (env.nodeEnv === 'production' && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get(/^\/(?!api\/).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
