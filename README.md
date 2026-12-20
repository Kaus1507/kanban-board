# TaskFlow – Full-Stack Kanban Board

A full-stack Kanban task management application built with **React + Vite + Tailwind CSS + `@dnd-kit`** on the frontend and a **Node.js REST API + Netlify Functions + Netlify Blobs** on the backend.

- **Frontend Live URL:** https://rococo-marshmallow-437d4c.netlify.app
- **Backend Live URL:** https://rococo-marshmallow-437d4c.netlify.app/api

---

## Project Structure

```
kanban-board/
├── netlify/
│   └── functions/
│       └── api.mjs           # Netlify Function (/api & /api/*) backed by @netlify/blobs
├── public/
│   └── _redirects            # SPA fallback routing
├── server/
│   ├── fileStorage.js        # Local JSON file persistence adapter
│   ├── index.js              # Standalone Node.js HTTP REST server (:5000)
│   ├── taskService.js        # Shared validation, seeding & CRUD API router
│   └── taskService.test.js   # Automated unit & HTTP integration tests
├── src/
│   ├── components/           # Board, Column, TaskCard, TaskForm, TaskModal
│   ├── context/
│   │   └── TaskContext.jsx   # React state + /api/tasks sync + localStorage cache
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── netlify.toml
├── package.json
└── vite.config.js
```

---

## Backend REST API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api` | API metadata and available endpoints (`200 OK`) |
| `GET` | `/api/health` | Health status, active storage adapter, and task count |
| `GET` | `/api/tasks` | List all tasks (auto-seeds default tasks on first run) |
| `POST` | `/api/tasks` | Create a new task |
| `GET` | `/api/tasks/:id` | Fetch a single task by ID |
| `PUT` / `PATCH` | `/api/tasks/:id` | Update a task's fields or column status |
| `PUT` / `PATCH` | `/api/tasks/reorder` | Persist reordered/moved task list |
| `DELETE` | `/api/tasks/:id` | Delete a task by ID |

---

## Local Development

```bash
npm install
```

Start the standalone backend API (`http://localhost:5000/api`):

```bash
npm run server
```

Start the Vite frontend dev server (`http://localhost:5173`, proxying `/api` to `:5000`):

```bash
npm run dev
```

Run backend tests, linter, and production build:

```bash
npm test
npm run lint
npm run build
```
