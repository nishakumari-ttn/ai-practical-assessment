# Architecture — Folder Structure

**Task:** TASK-001 (Repository Setup)  
**Status:** Scaffolding only — no business logic, models, or feature routes yet.

## Repository Layout

```
support-ticket-management-system/
├── backend/                 # Node.js + Express + TypeScript API (scaffold)
├── frontend/                # React + Vite + TypeScript UI (scaffold)
├── docs/                    # Architecture and design notes
├── shared/                  # Shared tooling configuration (ESLint base)
├── tool-specific/           # Cursor workflow and specification documents
├── .env.example             # Root env reference (points to package examples)
├── .gitignore
├── .prettierrc.json         # Shared Prettier config
├── .prettierignore
└── package.json             # npm workspaces root
```

## Package Responsibilities

| Package   | Stack                         | Purpose (current)                    |
|-----------|-------------------------------|--------------------------------------|
| `backend` | Express, TypeScript, Mongoose | Layered API scaffold (TASK-003), models, env config |

See [backend-architecture.md](./backend-architecture.md) for layer responsibilities and request flow.
| `frontend`| React, Vite, TypeScript       | Dev server scaffold, API URL via env |

## Planned Additions (downstream tasks)

| Task     | Location (planned) |
|----------|--------------------|
| TASK-002 | `backend/src/models/`, MongoDB connection, seed scripts |
| TASK-003 | `backend/src/routes/`, `controllers/`, `services/`, `repositories/`, `middleware/` — see [backend-architecture.md](./backend-architecture.md) |
| TASK-004 | `backend/src/middleware/`, error utilities, validation helpers |
| TASK-005 | `backend/src/domain/` state machine module |
| TASK-006 | `backend/src/routes/`, controllers, services (ticket/comment API) |
| TASK-007 | `frontend/src/pages/`, components, API client |
| TASK-008 | Test harness, unit and integration tests (root or per-package) |
| TASK-009 | Root `README.md` setup and run instructions |

Test execution support is deferred to **TASK-008**; TASK-001 provides the workspace structure only.

## Environment Variables

| Variable            | Package  | Description                          |
|---------------------|----------|--------------------------------------|
| `PORT`              | backend  | HTTP listen port (default `3001`)    |
| `MONGODB_URI`       | backend  | MongoDB connection string            |
| `VITE_API_BASE_URL` | frontend | Backend API base URL for future client |

## Development Commands

Run from repository root:

| Command              | Description                    |
|----------------------|--------------------------------|
| `npm install`        | Install all workspace packages |
| `npm run dev:backend`| Start backend dev server       |
| `npm run dev:frontend`| Start frontend dev server     |
| `npm run dev`        | Start both concurrently        |
| `npm run lint`       | Lint backend and frontend      |
| `npm run format`     | Format with Prettier           |

## References

- [spec.md](../tool-specific/cursor-workflow/spec.md)
- [tasks.md](../tool-specific/cursor-workflow/tasks.md)
