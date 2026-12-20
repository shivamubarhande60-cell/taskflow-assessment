const env = require('./config/env');
const { runMigrations } = require('./db/migrate');
const { createApp } = require('./app');

runMigrations();

const app = createApp();
app.listen(env.port, () => {
  console.log(`TaskFlow API server running at http://localhost:${env.port}`);
});
