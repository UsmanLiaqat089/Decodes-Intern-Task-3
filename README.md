# Project 3 — Database Integration (Taskline API, SQLite)

Same API as Project 2, but every route now reads/writes a real SQLite database
(`taskline.db`) instead of an in-memory array — your data survives a restart.

Uses Node's **built-in `node:sqlite` module** (no native compilation needed,
so `npm install` stays simple). If you'd rather practice with PostgreSQL or
MongoDB instead, swap `db.js` for `pg` or `mongoose` — the route logic in
`server.js` stays conceptually the same.

## How to run
```bash
cd project3
npm install
npm start
# Server runs at http://localhost:3001
# A taskline.db file appears in this folder on first run
```

## Schema (see schema.sql)
```
users                          tasks
------------------             ------------------------------
id (PK)                        id (PK)
name                           user_id (FK -> users.id)
email (UNIQUE)                 title (CHECK length 1-120)
created_at                     priority (CHECK in low/medium/high)
                                done (CHECK 0 or 1)
                                created_at
```
- **Foreign key** (`user_id`) enforces every task belongs to a real user.
- **CHECK constraints** stop bad data even if a bug slips past API validation.
- **UNIQUE** on `email` prevents duplicate accounts.

## Proving persistence
```bash
# 1. Create a task
curl -X POST localhost:3001/tasks -H "Content-Type: application/json" -d '{"title":"Survive a restart"}'

# 2. Stop the server (Ctrl+C), then start it again
npm start

# 3. It's still there
curl localhost:3001/tasks
```

## Security: parameterized queries
Every query in `server.js` uses `?` placeholders, e.g.:
```js
db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
```
Try sending a title like `x'); DROP TABLE tasks;--` through `POST /tasks` —
it gets stored as a literal string, not executed as SQL. That's the
difference parameterized queries make over string concatenation.

## Key requirements covered
- Schema design with primary/foreign keys and constraints
- Real CRUD against a persistent database
- SQL injection prevention via parameterized queries
