// A small in-memory limiter, enough to slow down password guessing on a single
// server. A multi-server deployment would need a shared store such as Redis.

function createRateLimiter({ windowMs, max, message }) {
  const hits = new Map(); // key -> { count, resetAt }

  function current(key) {
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= Date.now()) {
      hits.delete(key);
      return null;
    }
    return entry;
  }

  return {
    // Blocks the request when the key has used up its attempts.
    check(req, res, next) {
      const entry = current(req.ip);
      if (entry && entry.count >= max) {
        const retryAfter = Math.ceil((entry.resetAt - Date.now()) / 1000);
        res.set('Retry-After', String(retryAfter));
        return res.status(429).json({
          error: message || 'Too many attempts. Please try again later.',
        });
      }
      return next();
    },
    recordFailure(req) {
      const entry = current(req.ip);
      if (entry) {
        entry.count += 1;
      } else {
        hits.set(req.ip, { count: 1, resetAt: Date.now() + windowMs });
      }
    },
    reset(req) {
      hits.delete(req.ip);
    },
  };
}

module.exports = { createRateLimiter };
