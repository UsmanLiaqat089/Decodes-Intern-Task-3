-- Project 3: Database Integration
-- Pillar 1 (The Blueprint): schema design with proper constraints.
--
-- This schema is intentionally relational (1 user : many tasks) so it
-- demonstrates a real foreign key relationship, not just a single flat table.

CREATE TABLE IF NOT EXISTS users (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  name      TEXT NOT NULL,
  email     TEXT NOT NULL UNIQUE,          -- UNIQUE: no duplicate accounts
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS tasks (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL,
  title      TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 120),
  priority   TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  done       INTEGER NOT NULL DEFAULT 0 CHECK (done IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),

  -- Foreign Key: every task must point to a real user (referential integrity)
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- A default user so the API has something to attach tasks to out of the box.
INSERT INTO users (name, email)
SELECT 'Demo User', 'demo@taskline.local'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'demo@taskline.local');
