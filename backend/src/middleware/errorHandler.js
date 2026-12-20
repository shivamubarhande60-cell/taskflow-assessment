const env = require('../config/env');

class HttpError extends Error {
  constructor(statusCode, message, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

function errorHandler(err, req, res, _next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON.' });
  }

  const status = err.statusCode || 500;
  if (status >= 500 && env.nodeEnv !== 'test') {
    console.error('[Server Error]', err);
  }

  const payload = {
    error: status >= 500 ? 'An unexpected server error occurred.' : err.message,
  };

  if (err.details) {
    payload.details = err.details;
  }

  res.status(status).json(payload);
}

module.exports = { HttpError, notFoundHandler, errorHandler };
