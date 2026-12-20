const fs = require('node:fs');
const path = require('node:path');
const { getDb } = require('./connection');

function runMigrations(db = getDb()) {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schemaSql);
}

if (require.main === module) {
  runMigrations();
  console.log('Database migrations applied successfully.');
}

module.exports = { runMigrations };
