/**
 * db.js
 * --------------------------------------------------------------
 * Minimal file-based data store for TaskFlow.
 *
 * Why a JSON file instead of a full database engine?
 * This project intentionally uses a lightweight persistence layer
 * (a single JSON file on disk) instead of MongoDB/MySQL so that the
 * whole application can be cloned and run with zero external
 * services or database installation. All reads/writes go through
 * this module, so swapping in a real database later (e.g. MongoDB
 * with Mongoose, or SQLite) would only require changing this file -
 * the route handlers in server.js never touch the file system
 * directly.
 * --------------------------------------------------------------
 */

const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, 'data', 'tasks.json');

// Make sure the data folder + file exist before the server starts.
function ensureDbFile() {
  const dir = path.dirname(DB_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({ tasks: [], nextId: 1 }, null, 2));
  }
}

// Read the full database object from disk.
function readDb() {
  ensureDbFile();
  const raw = fs.readFileSync(DB_FILE, 'utf-8');
  return JSON.parse(raw);
}

// Persist the full database object back to disk.
function writeDb(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// ---- Public data-access functions used by the routes ----

function getAllTasks() {
  return readDb().tasks;
}

function getTaskById(id) {
  return readDb().tasks.find((t) => t.id === id);
}

function createTask({ title, priority = 'medium', dueDate = null }) {
  const db = readDb();
  const newTask = {
    id: db.nextId,
    title: title.trim(),
    priority,                // 'low' | 'medium' | 'high'
    dueDate,                 // ISO date string or null
    completed: false,
    createdAt: new Date().toISOString(),
  };
  db.tasks.push(newTask);
  db.nextId += 1;
  writeDb(db);
  return newTask;
}

function updateTask(id, updates) {
  const db = readDb();
  const task = db.tasks.find((t) => t.id === id);
  if (!task) return null;

  // Only allow a known, safe set of fields to be changed.
  const allowedFields = ['title', 'priority', 'dueDate', 'completed'];
  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(updates, field)) {
      task[field] = updates[field];
    }
  }
  writeDb(db);
  return task;
}

function deleteTask(id) {
  const db = readDb();
  const index = db.tasks.findIndex((t) => t.id === id);
  if (index === -1) return false;
  db.tasks.splice(index, 1);
  writeDb(db);
  return true;
}

function getStats() {
  const tasks = getAllTasks();
  return {
    total: tasks.length,
    completed: tasks.filter((t) => t.completed).length,
    pending: tasks.filter((t) => !t.completed).length,
    highPriorityPending: tasks.filter((t) => !t.completed && t.priority === 'high').length,
  };
}

module.exports = {
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  getStats,
};
