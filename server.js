// Project 3: Database Integration
// Same routes as Project 2, but every operation now hits a real SQLite
// database instead of an in-memory array — data survives a server restart.
//
// Pillar 3 (The Action): CRUD mapped to RESTful HTTP, same as before.
// Pillar 4 (The Shield): every query below is PARAMETERIZED (uses ? placeholders).
// Never string-concatenate user input into SQL — that's how SQL injection happens.

const express = require('express');
const cors = require('cors');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const VALID_PRIORITIES = ['low', 'medium', 'high'];
const DEFAULT_USER_ID = 1; // the seeded demo user from schema.sql

// ---------- Validation (same rules as Project 2) ----------
function validateTaskInput(body, { partial = false } = {}) {
  const errors = [];

  if (!partial || body.title !== undefined) {
    if (typeof body.title !== 'string' || body.title.trim().length === 0) {
      errors.push('title is required and must be a non-empty string.');
    } else if (body.title.length > 120) {
      errors.push('title must be 120 characters or fewer.');
    }
  }

  if (body.priority !== undefined && !VALID_PRIORITIES.includes(body.priority)) {
    errors.push(`priority must be one of: ${VALID_PRIORITIES.join(', ')}.`);
  }

  if (body.done !== undefined && typeof body.done !== 'boolean') {
    errors.push('done must be a boolean.');
  }

  return errors;
}

// ---------- Routes ----------

// GET /tasks - list all tasks (optionally filter by ?done=true/false)
app.get('/tasks', (req, res) => {
  let rows;
  if (req.query.done !== undefined) {
    const wantDone = req.query.done === 'true' ? 1 : 0;
    // Parameterized: the value is bound, never concatenated into the string.
    rows = db.prepare('SELECT * FROM tasks WHERE done = ? ORDER BY id').all(wantDone);
  } else {
    rows = db.prepare('SELECT * FROM tasks ORDER BY id').all();
  }
  res.status(200).json(rows.map(toApiShape));
});

// GET /tasks/:id
app.get('/tasks/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!row) {
    return res.status(404).json({ error: `Task ${req.params.id} not found.` });
  }
  res.status(200).json(toApiShape(row));
});

// POST /tasks - create
app.post('/tasks', (req, res) => {
  const errors = validateTaskInput(req.body);
  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  try {
    const stmt = db.prepare(
      'INSERT INTO tasks (user_id, title, priority, done) VALUES (?, ?, ?, 0)'
    );
    const info = stmt.run(DEFAULT_USER_ID, req.body.title.trim(), req.body.priority || 'medium');
    const created = db.prepare('SELECT * FROM tasks WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json(toApiShape(created));
  } catch (err) {
    // CHECK constraints from schema.sql land here if something slips past validation.
    res.status(400).json({ error: 'Could not create task.', detail: err.message });
  }
});

// PUT /tasks/:id - full replace
app.put('/tasks/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: `Task ${req.params.id} not found.` });
  }

  const errors = validateTaskInput(req.body);
  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  db.prepare('UPDATE tasks SET title = ?, priority = ?, done = ? WHERE id = ?').run(
    req.body.title.trim(),
    req.body.priority || 'medium',
    req.body.done ? 1 : 0,
    req.params.id
  );

  const updated = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  res.status(200).json(toApiShape(updated));
});

// PATCH /tasks/:id - partial update
app.patch('/tasks/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: `Task ${req.params.id} not found.` });
  }

  const errors = validateTaskInput(req.body, { partial: true });
  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  const next = {
    title: req.body.title !== undefined ? req.body.title.trim() : existing.title,
    priority: req.body.priority !== undefined ? req.body.priority : existing.priority,
    done: req.body.done !== undefined ? (req.body.done ? 1 : 0) : existing.done
  };

  db.prepare('UPDATE tasks SET title = ?, priority = ?, done = ? WHERE id = ?').run(
    next.title, next.priority, next.done, req.params.id
  );

  const updated = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  res.status(200).json(toApiShape(updated));
});

// DELETE /tasks/:id
app.delete('/tasks/:id', (req, res) => {
  const info = db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
  if (info.changes === 0) {
    return res.status(404).json({ error: `Task ${req.params.id} not found.` });
  }
  res.status(204).send();
});

// ---------- Helpers ----------
// SQLite stores booleans as 0/1 — convert back to true/false for the API response.
function toApiShape(row) {
  return { ...row, done: Boolean(row.done) };
}

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found.' });
});

app.listen(PORT, () => {
  console.log(`Taskline API (SQLite) running at http://localhost:${PORT}`);
  console.log(`Database file: ${require('path').join(__dirname, 'taskline.db')}`);
});
