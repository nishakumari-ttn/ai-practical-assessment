# Backend Architecture

**Task:** TASK-003 (Backend Architecture)  
**Spec reference:** [spec.md](../tool-specific/cursor-workflow/spec.md) §6

## Layer Responsibilities

| Layer | Path | Responsibility |
|-------|------|----------------|
| **Configuration** | `src/config/` | Environment variables, MongoDB connection |
| **Constants** | `src/constants/` | HTTP status codes, API path segments |
| **Routes** | `src/routes/` | Mount HTTP paths, wire middleware and controllers |
| **Controllers** | `src/controllers/` | Parse HTTP input, call services, send responses |
| **Services** | `src/services/` | Business logic and orchestration (TASK-006) |
| **Repositories** | `src/repositories/` | Mongoose query wrappers — no HTTP, no business rules |
| **Models** | `src/models/` | Mongoose schemas (TASK-002) |
| **Domain** | `src/domain/` | Pure state machine logic (TASK-005) |
| **Middleware** | `src/middleware/` | Cross-cutting HTTP (errors, async wrapper) |
| **Validators** | `src/validators/` | Input validation (TASK-004, TASK-006) |
| **Utilities** | `src/utils/` | Pure helpers (e.g. ObjectId check) |

## Dependency Direction

```
Routes → Controllers → Services → Repositories → Models
                              ↘ Domain (state machine)
```

- Controllers must not import Mongoose models directly.
- Services must not import Express types.
- Domain must not import Express or Mongoose.

## API Mount Points

All feature routes are mounted under **`/api`**:

| Method | Path | Spec §6 | Status |
|--------|------|---------|--------|
| GET | `/api/health` | Infrastructure | Implemented |
| POST | `/api/tickets` | §6.1 | Stub (501) — TASK-006 |
| GET | `/api/tickets` | §6.1 | Stub (501) — TASK-006 |
| GET | `/api/tickets/:id` | §6.1 | Stub (501) — TASK-006 |
| PATCH | `/api/tickets/:id` | §6.1 | Stub (501) — TASK-006 |
| POST | `/api/tickets/:ticketId/comments` | §6.2 | Stub (501) — TASK-006 |

Frontend should use `VITE_API_BASE_URL=http://localhost:3001/api` (TASK-007).

## Request Flow

```
HTTP Request
  → express.json()          (app.ts)
  → /api router             (routes/index.ts)
  → feature router          (ticket.routes.ts | health.routes.ts)
  → asyncHandler            (middleware/asyncHandler.ts)
  → controller              (controllers/*.ts)
  → service                 (services/*.ts)        [TASK-006]
  → domain                  (domain/*.ts)          [TASK-005 — status transitions]
  → repository              (repositories/*.ts)
  → model / MongoDB
  ← JSON response
  → errorHandler            (middleware/errorHandler.ts) [TASK-004 expands]
```

## Application Bootstrap

| File | Role |
|------|------|
| `src/index.ts` | Connect DB, create app, start server, graceful shutdown |
| `src/app.ts` | `createApp()` — Express setup, route mounting (exported for tests) |

## Downstream Tasks

| Task | Location |
|------|----------|
| TASK-004 | `middleware/errorHandler.ts`, `validators/`, `errors/` — see [error-handling.md](./error-handling.md) |
| TASK-005 | `domain/stateMachine.ts` |
| TASK-006 | `controllers/`, `services/`, `repositories/` (full implementation) |
| TASK-008 | Import `createApp()` for supertest integration tests |

## References

- [error-handling.md](./error-handling.md)
- [schema-decisions.md](./schema-decisions.md)
- [architecture.md](./architecture.md)
