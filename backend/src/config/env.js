const path = require('node:path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  dbPath: process.env.DB_PATH || './data/app.db',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
};

if (!env.jwtSecret) {
  if (env.nodeEnv === 'test') {
    env.jwtSecret = 'test-only-jwt-secret-key';
  } else {
    throw new Error('JWT_SECRET environment variable is required.');
  }
}

module.exports = env;
