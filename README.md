# TaskFlow

**Author:** Milad

A simple, responsive task management web application built for the course
**Project Java and Web Development (DLBCSPJWD01)**.

TaskFlow lets a user add tasks with a priority and an optional due date, mark
them complete, filter the list, and delete tasks — all backed by a real
Node.js/Express server rather than only client-side state.

---

## 1. Concept

**Purpose:** Give a single user a lightweight, distraction-free place to track
daily tasks without the clutter of a full project-management tool.

**Target user group:** Anyone who wants a personal to-do list — students,
teachers, freelancers — who values speed over features.

**Benefit to the user:** One screen, one input field, instant feedback. Tasks
are saved on the server, so the list survives a page refresh or a different
browser tab, unlike a purely client-side to-do app.

**Technology choices:**

| Layer    | Technology                                  | Why |
|----------|----------------------------------------------|-----|
| Front-end | HTML5, CSS3, vanilla JavaScript (Fetch API) | No build step, fast to load, satisfies the "HTML/CSS/JS" requirement directly |
| Back-end  | Node.js + Express                           | Lightweight, widely used, easy to extend with more routes |
| Storage   | A JSON file on disk (`backend/data/tasks.json`), accessed through `db.js` | Zero external services to install — the whole project runs with one `npm install` and `npm start`. The data-access logic is isolated in one file, so swapping in MongoDB/SQLite later only means editing `db.js`, not the routes or the front-end |

---

## 2. Features / dynamic aspects

The front-end talks to the back-end through two distinct dynamic interactions
(both required by the assignment), implemented with `fetch()` in
`frontend/app.js`:

1. **Loading data dynamically** — on page load, the page calls
   `GET /api/tasks` and `GET /api/stats` and renders the results into the DOM.
2. **Sending changes to the server** — adding a task (`POST /api/tasks`),
   completing/un-completing a task (`PATCH /api/tasks/:id`), and deleting a
   task (`DELETE /api/tasks/:id`) all update the server, and the UI re-renders
   from the server's response afterwards (the server is always the source of
   truth).

Other requirements covered:

- **Responsive design** — the layout uses CSS Grid/Flexbox with a single
  breakpoint at 560px; the composer (add-task) row stacks vertically and the
  stats grid switches from 4 to 2 columns on small screens. Test by resizing
  the browser or opening the app on a phone.
- **Filters** — All / Pending / Completed, handled entirely client-side
  against the last fetched data set (no extra request needed).

---

## 3. Project structure

```
taskflow/
├── backend/
│   ├── server.js        # Express app + REST API routes
│   ├── db.js             # File-based data-access layer (the "database")
│   ├── package.json
│   └── data/             # Created automatically at first run (tasks.json)
├── frontend/
│   ├── index.html        # Page structure
│   ├── styles.css        # Responsive styling
│   └── app.js             # Fetch calls + DOM rendering (the dynamic logic)
└── README.md
```

---

## 4. Installation & running the app

**Requirements:** [Node.js](https://nodejs.org) version 18 or later (includes npm).

```bash
# 1. Move into the backend folder
cd taskflow/backend

# 2. Install dependencies (Express, CORS)
npm install

# 3. Start the server
npm start
```

You should see:

```
TaskFlow server running at http://localhost:3000
```

Open **http://localhost:3000** in a browser — the Express server serves the
front-end files directly, so no separate front-end server is needed.

To test the responsive view: open the browser's dev tools (F12), toggle
device toolbar, and pick a phone size, or simply resize the browser window.

---

## 5. API reference

| Method | Endpoint           | Body                                              | Description |
|--------|--------------------|----------------------------------------------------|--------------|
| GET    | `/api/tasks`        | —                                                   | List all tasks, newest first |
| GET    | `/api/stats`        | —                                                   | Summary counts for the header |
| POST   | `/api/tasks`        | `{ title, priority?, dueDate? }`                   | Create a task |
| PATCH  | `/api/tasks/:id`    | any of `{ title, priority, dueDate, completed }`   | Update a task |
| DELETE | `/api/tasks/:id`    | —                                                   | Delete a task |

---

## 6. Manual test cases

| # | Steps | Expected result |
|---|-------|------------------|
| 1 | Load the app with no tasks | Empty-state message is shown, all stats read 0 |
| 2 | Type a title, leave priority as default, click "Add task" | Task appears at the top of the list, total/pending counts increase by 1 |
| 3 | Submit the form with an empty title | Inline error message appears, no request is sent to the server |
| 4 | Click the circular checkbox on a task | Task gets a strikethrough style, "pending" count decreases, "done" count increases |
| 5 | Click "Pending" filter after completing a task | Completed task disappears from the visible list (still exists in data) |
| 6 | Click the ✕ button on a task | Task is removed from the list and from `data/tasks.json` |
| 7 | Resize the browser to ~375px width | Composer fields stack vertically, stats grid becomes 2 columns, all text remains readable |
| 8 | Stop and restart the server | Previously added tasks are still present (confirms server-side persistence) |

---

## 7. Notes on design choices

- A JSON file was deliberately chosen over MongoDB/MySQL so the project has
  **no external dependencies to install** beyond Node itself — important for
  graders running the project from a fresh clone.
- All data-access code is isolated in `db.js`, so the storage layer could be
  swapped for a real database without changing `server.js` or the front-end.
- Input validation happens both in the browser (clear inline error, no wasted
  request) and on the server (the API never trusts the client).
