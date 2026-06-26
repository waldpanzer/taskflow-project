/**
 * server.js
 * --------------------------------------------------------------
 * TaskFlow - backend entry point.
 *
 * Tech stack: Node.js + Express.
 * This server exposes a small REST API that the front-end (plain
 * HTML/CSS/JavaScript) talks to via fetch(). It also serves the
 * front-end's static files, so the whole app can run from a single
 * "npm start" command.
 *
 * Endpoints:
 *   GET    /api/tasks        -> list all tasks
 *   POST   /api/tasks        -> create a new task
 *   PATCH  /api/tasks/:id    -> update a task (title/priority/completed/dueDate)
 *   DELETE /api/tasks/:id    -> delete a task
 *   GET    /api/stats        -> summary counts for the dashboard header
 * --------------------------------------------------------------
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// ---- Middleware ----
app.use(cors());            // allow the front-end to call the API during local dev
app.use(express.json());    // parse JSON request bodies

// Serve the front-end (HTML/CSS/JS) as static files.
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// ---- API routes ----

// GET /api/tasks - return every task, newest first
app.get('/api/tasks', (req, res) => {
  const tasks = db.getAllTasks().slice().reverse();
  res.json(tasks);
});

// GET /api/stats - small summary used in the dashboard header
app.get('/api/stats', (req, res) => {
  res.json(db.getStats());
});

// POST /api/tasks - create a task
// Expected body: { title: string, priority?: 'low'|'medium'|'high', dueDate?: string }
app.post('/api/tasks', (req, res) => {
  const { title, priority, dueDate } = req.body;

  if (!title || typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({ error: 'A non-empty "title" is required.' });
  }

  const validPriorities = ['low', 'medium', 'high'];
  if (priority && !validPriorities.includes(priority)) {
    return res.status(400).json({ error: 'priority must be low, medium or high.' });
  }

  const task = db.createTask({ title, priority, dueDate });
  res.status(201).json(task);
});

// PATCH /api/tasks/:id - update a task (e.g. toggle completed, edit title)
app.patch('/api/tasks/:id', (req, res) => {
  const id = Number(req.params.id);
  const updated = db.updateTask(id, req.body);

  if (!updated) {
    return res.status(404).json({ error: `Task ${id} not found.` });
  }
  res.json(updated);
});

// DELETE /api/tasks/:id - remove a task
app.delete('/api/tasks/:id', (req, res) => {
  const id = Number(req.params.id);
  const wasDeleted = db.deleteTask(id);

  if (!wasDeleted) {
    return res.status(404).json({ error: `Task ${id} not found.` });
  }
  res.status(204).send();
});

// Fallback: any unknown route under /api returns a clean 404 JSON error
// instead of an HTML error page.
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Unknown API endpoint.' });
});

app.listen(PORT, () => {
  console.log(`TaskFlow server running at http://localhost:${PORT}`);
});
