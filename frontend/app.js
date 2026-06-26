/**
 * app.js
 * --------------------------------------------------------------
 * Front-end logic for TaskFlow.
 *
 * This file is responsible for the two required "dynamic aspects"
 * of the assignment - i.e. interactions with the Node/Express
 * back-end that are driven by JavaScript:
 *
 *   1) Loading tasks from the server (GET /api/tasks, GET /api/stats)
 *      and rendering them into the page on load and after every change.
 *   2) Sending changes to the server as the user interacts with the
 *      UI: creating a task (POST), toggling/editing a task (PATCH),
 *      and removing a task (DELETE).
 *
 * No framework is used - this is plain DOM manipulation with the
 * Fetch API, to keep the front-end stack to HTML, CSS and JS as
 * required by the assignment brief.
 * --------------------------------------------------------------
 */

const API_BASE = '/api';

// ---- Cached DOM references ----
const taskListEl = document.getElementById('task-list');
const emptyStateEl = document.getElementById('empty-state');
const taskTemplate = document.getElementById('task-template');
const formErrorEl = document.getElementById('form-error');

const titleInput = document.getElementById('task-input');
const priorityInput = document.getElementById('priority-input');
const dueInput = document.getElementById('due-input');
const addBtn = document.getElementById('add-btn');

const filterButtons = document.querySelectorAll('.filter-btn');

let currentFilter = 'all';   // 'all' | 'pending' | 'completed'
let cachedTasks = [];        // last data fetched from the server

// ---------------------------------------------------------------
// Data layer: talk to the backend
// ---------------------------------------------------------------

async function fetchTasks() {
  const res = await fetch(`${API_BASE}/tasks`);
  if (!res.ok) throw new Error('Failed to load tasks');
  return res.json();
}

async function fetchStats() {
  const res = await fetch(`${API_BASE}/stats`);
  if (!res.ok) throw new Error('Failed to load stats');
  return res.json();
}

async function createTask(payload) {
  const res = await fetch(`${API_BASE}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || 'Could not create task');
  }
  return res.json();
}

async function patchTask(id, updates) {
  const res = await fetch(`${API_BASE}/tasks/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  });
  if (!res.ok) throw new Error('Could not update task');
  return res.json();
}

async function removeTask(id) {
  const res = await fetch(`${API_BASE}/tasks/${id}`, { method: 'DELETE' });
  if (!res.ok && res.status !== 204) throw new Error('Could not delete task');
}

// ---------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------

function applyFilter(tasks) {
  if (currentFilter === 'pending') return tasks.filter((t) => !t.completed);
  if (currentFilter === 'completed') return tasks.filter((t) => t.completed);
  return tasks;
}

function formatDueDate(dueDate) {
  if (!dueDate) return '';
  const d = new Date(dueDate);
  if (Number.isNaN(d.getTime())) return '';
  return `Due ${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
}

function renderTasks(tasks) {
  const visible = applyFilter(tasks);

  taskListEl.innerHTML = '';
  emptyStateEl.hidden = visible.length !== 0;

  visible.forEach((task) => {
    const node = taskTemplate.content.firstElementChild.cloneNode(true);
    node.dataset.id = task.id;
    node.dataset.priority = task.priority;
    node.classList.toggle('is-complete', task.completed);

    node.querySelector('.task__title').textContent = task.title;
    node.querySelector('.task__priority').textContent = task.priority;
    node.querySelector('.task__due').textContent = formatDueDate(task.dueDate);

    node.querySelector('.task__check').addEventListener('click', () => {
      handleToggleComplete(task.id, !task.completed);
    });

    node.querySelector('.task__delete').addEventListener('click', () => {
      handleDeleteTask(task.id);
    });

    taskListEl.appendChild(node);
  });
}

function renderStats(stats) {
  document.getElementById('stat-total').textContent = stats.total;
  document.getElementById('stat-pending').textContent = stats.pending;
  document.getElementById('stat-done').textContent = stats.completed;
  document.getElementById('stat-urgent').textContent = stats.highPriorityPending;
}

// ---------------------------------------------------------------
// Orchestration: load everything, refresh after any change
// ---------------------------------------------------------------

async function refreshAll() {
  try {
    const [tasks, stats] = await Promise.all([fetchTasks(), fetchStats()]);
    cachedTasks = tasks;
    renderTasks(cachedTasks);
    renderStats(stats);
  } catch (err) {
    console.error(err);
    formErrorEl.textContent = 'Could not reach the server. Please try again.';
  }
}

// ---------------------------------------------------------------
// Event handlers
// ---------------------------------------------------------------

async function handleAddTask() {
  const title = titleInput.value.trim();
  formErrorEl.textContent = '';

  if (!title) {
    formErrorEl.textContent = 'Please enter a task description.';
    titleInput.focus();
    return;
  }

  const payload = {
    title,
    priority: priorityInput.value,
    dueDate: dueInput.value || null,
  };

  addBtn.disabled = true;
  try {
    await createTask(payload);
    titleInput.value = '';
    dueInput.value = '';
    priorityInput.value = 'medium';
    await refreshAll();
    titleInput.focus();
  } catch (err) {
    formErrorEl.textContent = err.message;
  } finally {
    addBtn.disabled = false;
  }
}

async function handleToggleComplete(id, completed) {
  try {
    await patchTask(id, { completed });
    await refreshAll();
  } catch (err) {
    console.error(err);
    formErrorEl.textContent = 'Could not update that task.';
  }
}

async function handleDeleteTask(id) {
  try {
    await removeTask(id);
    await refreshAll();
  } catch (err) {
    console.error(err);
    formErrorEl.textContent = 'Could not delete that task.';
  }
}

function handleFilterClick(event) {
  const btn = event.currentTarget;
  currentFilter = btn.dataset.filter;

  filterButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
  renderTasks(cachedTasks);
}

// ---------------------------------------------------------------
// Wire up events + initial load
// ---------------------------------------------------------------

addBtn.addEventListener('click', handleAddTask);
titleInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') handleAddTask();
});
filterButtons.forEach((btn) => btn.addEventListener('click', handleFilterClick));

document.addEventListener('DOMContentLoaded', refreshAll);
