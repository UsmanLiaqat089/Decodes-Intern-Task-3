// Pillar 2 (The Bridge): a small dedicated module that owns the DB connection.
// Uses Node's built-in 'node:sqlite' module (no external native dependency
// to compile, which keeps setup friction-free) instead of a third-party driver.

const { DatabaseSync } = require('node:sqlite');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'taskline.db');
const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA foreign_keys = ON;'); // SQLite needs this explicitly enabled

// Run schema.sql once on startup — safe to re-run because of IF NOT EXISTS.
const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
db.exec(schema);

module.exports = db;
