const path = require('path');
const Database = require('better-sqlite3');
const { dbPath } = require('./env');

// La ruta es relativa a apps/api
const db = new Database(path.resolve(__dirname, '..', '..', dbPath));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

module.exports = db;
