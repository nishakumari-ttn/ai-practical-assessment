# Support Ticket Management System

Internal support ticketing application for creating, tracking, and resolving support requests. Tickets follow a strictly enforced lifecycle; **the backend is the authority for all status transitions** (not the browser UI alone).

This repository is a full-stack **npm workspaces** monorepo used to demonstrate AI-assisted engineering across requirements, design, implementation, testing, and documentation.

---

## Features

Maps to [spec.md §2](tool-specific/cursor-workflow/spec.md):

| Feature | Description |
|---------|-------------|
| **Ticket creation** | Create tickets with title, description, priority, creator, and optional assignee. New tickets start as **Open**. |
| **Ticket listing** | Paginated list with summary fields (id, title, status, priority, users, timestamps). |
| **Ticket detail** | View full ticket fields and associated comments. |
| **Ticket update** | Edit title, description, priority, and assignee. |
| **Status transitions** | Move tickets through the lifecycle; invalid transitions are rejected by the backend. |
| **Comments** | Add comments to existing tickets with a seeded author. |
| **Keyword search** | Search ticket title and description (case-insensitive, server-side). |
| **Status filtering** | Filter the list by one or more status values. |

### Valid status transitions (backend-enforced)

| From | To |
|------|-----|
| Open | In Progress |
| In Progress | Resolved |
| Resolved | Closed |
| Open | Cancelled |
| In Progress | Cancelled |

All other transitions are invalid. Terminal states (**Closed**, **Cancelled**) allow no further changes.

### Users and authentication

- **No login UI** — authentication is a project non-goal.
- **Users are seed-only** — three seeded roles (Admin, Support Engineer, Agent) are used for `createdBy`, `assignedTo`, and comment authors. There is no user registration or user-management API.

---

## Technology stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19, Vite 6, TypeScript, React Router |
| Backend | Node.js 20+, Express 5, TypeScript |
| Database | MongoDB with Mongoose |
| Tooling | ESLint, Prettier, npm workspaces |

---

## Architecture overview

```
Browser (React + Vite, :5173)
        │  HTTP / fetch
        ▼
Express API (:3001, prefix /api)
        │
        ├── Controllers  → parse HTTP, call services
        ├── Services     → business logic, validation orchestration
        ├── Domain       → pure ticket status state machine
        ├── Repositories → Mongoose queries
        └── Models       → MongoDB schemas
        │
        ▼
MongoDB (:27017, database support-tickets)
```

- **Backend layers:** routes → controllers → services → repositories → models; domain state machine is invoked from services for status changes.
- **Frontend:** pages and components call a typed API client (`frontend/src/api/`) that talks to the backend REST API.
- **Persistence:** tickets and comments are stored in MongoDB and survive restarts.

Further detail:

- [docs/architecture.md](docs/architecture.md) — repository layout
- [docs/backend-architecture.md](docs/backend-architecture.md) — backend layers and request flow
- [docs/error-handling.md](docs/error-handling.md) — API error envelope
- [docs/schema-decisions.md](docs/schema-decisions.md) — MongoDB schema and seed strategy

---

## Folder structure

```
support-ticket-management-system/
├── backend/                    # Express API
│   ├── src/
│   │   ├── config/             # env, database connection
│   │   ├── controllers/
│   │   ├── domain/             # ticket state machine + unit tests
│   │   ├── errors/
│   │   ├── middleware/
│   │   ├── models/             # User, Ticket, Comment
│   │   ├── repositories/
│   │   ├── routes/
│   │   ├── scripts/            # seed, smoke-api, verify-error-handling
│   │   ├── serializers/
│   │   ├── services/
│   │   ├── test/               # integration harness + setup (TASK-008)
│   │   ├── validators/
│   │   ├── app.ts
│   │   └── index.ts
│   └── .env.example
├── frontend/                   # React UI
│   ├── src/
│   │   ├── api/                # API client and types
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── pages/
│   │   └── ...
│   └── .env.example
├── docs/                       # Architecture and design notes
├── shared/eslint/              # Shared ESLint base config
├── tool-specific/cursor-workflow/  # Spec, tasks, acceptance criteria
├── package.json                # npm workspaces root
└── README.md
```

---

## Prerequisites

| Requirement | Notes |
|-------------|-------|
| **Node.js** | `>= 20.0.0` (see root `package.json` `engines`) |
| **npm** | Comes with Node.js; workspaces are used |
| **MongoDB** | Local instance reachable at `mongodb://localhost:27017` (or configure `MONGODB_URI`) |

### Default ports

| Service | Port | URL |
|---------|------|-----|
| Backend API | `3001` | `http://localhost:3001/api` |
| Frontend (Vite dev) | `5173` | `http://localhost:5173` |
| MongoDB | `27017` | `mongodb://localhost:27017/support-tickets` |

---

## MongoDB setup

1. Install and start MongoDB locally (or use Docker / MongoDB Atlas with a connection string).
2. The application uses database **`support-tickets`** by default (created on first write).
3. Ensure MongoDB is running **before** seeding or starting the backend.

**Verify connectivity:** after starting the backend, `GET http://localhost:3001/api/health` should return `{ "status": "ok" }`.

**MongoDB Compass:** the database may appear empty until the seed script or API writes data.

---

## Environment variables

Copy the package examples to local `.env` files (never commit `.env`):

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

| Variable | Package | Default | Description |
|----------|---------|---------|-------------|
| `PORT` | backend | `3001` | HTTP listen port for the API |
| `MONGODB_URI` | backend | `mongodb://localhost:27017/support-tickets` | MongoDB connection string |
| `TEST_MONGODB_URI` | backend | `mongodb://localhost:27017/support-tickets-test` | Isolated database for integration tests |
| `NODE_ENV` | backend | `development` | Node environment label |
| `VITE_API_BASE_URL` | frontend | `http://localhost:3001/api` | Backend API base URL (must include `/api`) |

See also the root [.env.example](.env.example) for a pointer to package-specific files.

---

## Installation

From the repository root:

```bash
npm install
```

This installs dependencies for `backend`, `frontend`, and shared tooling via npm workspaces.

---

## Seed data commands

Seed **users only** (idempotent — safe to re-run):

```bash
npm run seed -w backend
```

Creates or updates three users:

| Email | Role |
|-------|------|
| `admin@support.local` | Admin |
| `engineer@support.local` | Support Engineer |
| `agent@support.local` | Agent |

Run seed **after** MongoDB is available and `backend/.env` is configured.

---

## Start commands

### Backend (development)

```bash
npm run dev:backend
```

Or from the root (starts backend only):

```bash
npm run dev -w backend
```

API base: `http://localhost:3001/api`

### Frontend (development)

```bash
npm run dev:frontend
```

Open `http://localhost:5173` in a browser.

### Both together

```bash
npm run dev
```

Starts backend and frontend concurrently.

### Production-style build and run

```bash
npm run build
npm run start -w backend          # serves compiled backend from backend/dist
npm run preview -w frontend       # serves built frontend from frontend/dist
```

---

## Test and verification commands

Run from the repository root unless noted.

| Command | Scope | Description |
|---------|-------|-------------|
| `npm test` | root | Full backend suite — unit + integration (**76** tests; requires MongoDB) |
| `npm run test:unit -w backend` | backend | Unit tests — state machine (32) + validators (11) |
| `npm run test:integration -w backend` | backend | Integration tests against `TEST_MONGODB_URI` (33 tests) |
| `npm run lint` | root | ESLint for backend and frontend |
| `npm run build` | root | TypeScript compile (backend) + Vite build (frontend) |
| `npm run smoke:api -w backend` | backend | API smoke script — exercises REST endpoints against MongoDB (requires MongoDB + seed) |
| `npm run verify:errors -w backend` | backend | TASK-004 error-handling verification script |
| `npm run format:check` | root | Prettier check (optional) |

### Integration test suite (TASK-008)

Implemented under `backend/src/test/` using Node’s built-in test runner (not Jest/Supertest). Integration tests run against a **separate test database** (`support-tickets-test` by default via `TEST_MONGODB_URI`).

| Suite | Coverage |
|-------|----------|
| `transitions.valid.test.ts` | Valid status transitions (spec §7.1) |
| `transitions.invalid.test.ts` | Invalid transitions and terminal states |
| `tickets.integration.test.ts` | CRUD, comments, search/filter, validation |
| `persistence.test.ts` | Data survives disconnect/reconnect |

Integration tests run with `--test-concurrency=1` to avoid parallel files mutating the same test database.

Further detail: [test-strategy.md](test-strategy.md), [test-results.md](test-results.md).

### Verified command results (local run)

The following were executed successfully in the development environment:

- `npm run lint` — passed
- `npm run build` — passed
- `npm test` — **76/76 passed** (43 unit + 33 integration; requires MongoDB)
- `npm run verify:errors -w backend` — passed
- `npm run smoke:api -w backend` — **14/14 checks passed** (requires MongoDB running and seeded users)
- `npm run seed -w backend` — passed

---

## API overview

Base path: **`/api`**

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Health check |
| `GET` | `/users` | List seeded users (read-only, for UI dropdowns) |
| `POST` | `/tickets` | Create ticket |
| `GET` | `/tickets` | List tickets (`?q=`, `?status=`, `?page=`, `?limit=`) |
| `GET` | `/tickets/:id` | Ticket detail with comments |
| `PATCH` | `/tickets/:id` | Update fields and/or status |
| `POST` | `/tickets/:ticketId/comments` | Add comment |

### Example requests

```bash
# Health
curl http://localhost:3001/api/health

# List open tickets
curl "http://localhost:3001/api/tickets?status=Open"

# Search
curl "http://localhost:3001/api/tickets?q=login"
```

Error responses use a consistent JSON envelope: `{ "error": { "code", "message", "details?" } }`. See [docs/error-handling.md](docs/error-handling.md).

---

## Quick start (cold start)

1. Clone the repository.
2. Install prerequisites (Node.js 20+, MongoDB).
3. `npm install`
4. `cp backend/.env.example backend/.env`
5. `cp frontend/.env.example frontend/.env`
6. Start MongoDB.
7. `npm run seed -w backend`
8. `npm run dev`
9. Open `http://localhost:5173` — create a ticket, search/filter the list, update status, add a comment.

---

## Troubleshooting

| Problem | Likely cause | What to try |
|---------|--------------|-------------|
| Backend fails on startup | MongoDB not running | Start MongoDB; check `MONGODB_URI` in `backend/.env` |
| Empty user dropdowns | Seed not run | `npm run seed -w backend` |
| Frontend API errors / CORS | Wrong API URL | Set `VITE_API_BASE_URL=http://localhost:3001/api` in `frontend/.env` and restart Vite |
| `smoke:api` fails | Missing seed or MongoDB | Run seed; confirm MongoDB is up |
| `npm test` integration failures | MongoDB not running or DB contention | Start MongoDB; confirm `TEST_MONGODB_URI` points to an isolated test DB |
| Port already in use | Another process on 3001 or 5173 | Change `PORT` / Vite port or stop the conflicting process |
| Compass shows no database | Lazy DB creation | Run seed or create a ticket via the API/UI |

---

## Known limitations

- **No authentication** — anyone with network access to the API can use it in local dev.
- **No ticket deletion API** — tickets and comments are retained (see [docs/schema-decisions.md](docs/schema-decisions.md)).
- **Users are seed-only** — no create/update/delete user endpoints.
- **No frontend/E2E automated tests** — UI flows verified manually; backend coverage via `npm test` (76 tests). Use `smoke:api` for supplementary manual API checks.
- **No production deployment** — out of scope for this exercise.
- **Frontend status controls are UX hints only** — the backend state machine is authoritative; invalid transitions return `400 INVALID_TRANSITION`.

---

## Project workflow documents

| Document | Purpose |
|----------|---------|
| [tool-specific/cursor-workflow/project-context.md](tool-specific/cursor-workflow/project-context.md) | Business context, constraints, success criteria |
| [tool-specific/cursor-workflow/spec.md](tool-specific/cursor-workflow/spec.md) | Engineering specification (source of truth) |
| [tool-specific/cursor-workflow/tasks.md](tool-specific/cursor-workflow/tasks.md) | Implementation task plan |
| [tool-specific/cursor-workflow/acceptance-criteria.md](tool-specific/cursor-workflow/acceptance-criteria.md) | Verifiable acceptance criteria |
| [tool-specific/cursor-workflow/cursor-rules-or-instructions.md](tool-specific/cursor-workflow/cursor-rules-or-instructions.md) | Cursor workflow instructions |

---

## License

Private exercise repository — internal use.
