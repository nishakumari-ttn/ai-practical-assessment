# Design Notes

**Project:** Support Ticket Management System — Core tier  
**Sources:** [project-context.md](./tool-specific/cursor-workflow/project-context.md), [spec.md](./tool-specific/cursor-workflow/spec.md), [requirements-analysis.md](./requirements-analysis.md)  
**Related docs:** [api-contract.md](./api-contract.md), [data-model.md](./data-model.md), [docs/architecture.md](./docs/architecture.md), [docs/backend-architecture.md](./docs/backend-architecture.md), [docs/schema-decisions.md](./docs/schema-decisions.md), [docs/error-handling.md](./docs/error-handling.md), [ai-prompts/design.md](./ai-prompts/design.md)

---

## Architecture Overview

Full-stack **npm workspaces** monorepo. The browser talks to an Express REST API over HTTP; the API persists tickets and comments in MongoDB via Mongoose. Business rules—especially ticket status transitions—are enforced on the backend. The frontend is a consumer of the API and does not own lifecycle authority.

```
Browser (React 19 + Vite, :5173)
        │  fetch → VITE_API_BASE_URL (/api)
        ▼
Express 5 API (:3001)
  routes → controllers → services → repositories → models
                              └── domain/stateMachine.ts
        ▼
MongoDB (:27017)
  development: support-tickets
  test:        support-tickets-test
```

### Frontend

- **Location:** `frontend/`
- **Stack:** React 19, Vite 6, TypeScript, React Router
- **Structure:** Pages (`pages/`), reusable components (`components/`), custom hooks (`hooks/`), typed API client (`api/`), local constants mirroring backend transition rules (`constants/statusTransitions.ts`)
- **Routes:** `/tickets` (list), `/tickets/new` (create), `/tickets/:id` (detail, update, comment)
- **API integration:** Centralized `apiRequest` wrapper in `frontend/src/api/client.ts`; base URL from `VITE_API_BASE_URL` (default `http://localhost:3001/api`)
- **State:** Page-level hooks (`useTicketList`, `useTicketDetail`, `useUsers`) fetch from API; no global state library
- **Types:** Defined in `frontend/src/api/types.ts` (not a shared workspace package)

### Backend

- **Location:** `backend/`
- **Stack:** Node.js 20+, Express 5, TypeScript, Mongoose 8, tsx (development)
- **Structure:** Layered architecture per TASK-003 — routes, controllers, services, repositories, models, domain, validators, serializers, middleware, errors
- **API prefix:** All feature routes under `/api`
- **Supporting modules:** Serializers map Mongoose documents to JSON (`id` string, populated user summaries); scripts for seed, smoke API, and error verification
- **Tests:** Co-located under `backend/src/test/` and `backend/src/domain/`

### Database

- **Engine:** MongoDB (local development; connection string via `MONGODB_URI`)
- **ODM:** Mongoose schemas in `backend/src/models/` (User, Ticket, Comment)
- **Connection:** `backend/src/config/database.ts`
- **Seed:** Users only via `npm run seed -w backend`; tickets and comments created through API or test fixtures
- **No separate `database/` package** — persistence lives entirely in the backend workspace

**Monorepo note:** `shared/` contains ESLint base configuration only (`shared/eslint/`). Enum values are defined separately in `backend/src/models/enums.ts` and mirrored in `frontend/src/api/types.ts` and `frontend/src/constants/`.

---

## Frontend Design

### Page responsibilities

| Page | Path | Behavior |
|------|------|----------|
| Ticket list | `/tickets` | Fetches paginated tickets; debounced keyword search (`q`); multi-select status filter; links to detail |
| Create ticket | `/tickets/new` | Form for title, description, priority, creator, optional assignee; submits `POST /api/tickets` |
| Ticket detail | `/tickets/:id` | Loads ticket + comments; inline field update and status transition via `PATCH`; comment form via `POST .../comments` |

### API client layer

- **`api/client.ts`** — `fetch` wrapper; throws `ApiError` on non-2xx responses
- **`api/ApiError.ts`** — Parses `{ error: { code, message, details? } }`; exposes `message` and field-level `details` for forms
- **`api/tickets.ts`, `api/comments.ts`, `api/users.ts`** — Typed endpoint functions

### Status transition UX

`frontend/src/constants/statusTransitions.ts` mirrors spec §5.2 for **UX hints only** — e.g., dropdown shows only allowed next statuses. The file explicitly documents that the backend remains authoritative. Invalid transitions attempted via the UI surface the API error message; the UI does not optimistically persist status changes.

### Form validation

Optional client-side checks in `frontend/src/utils/validation.ts` improve UX (empty field feedback before submit). All correctness is enforced by the backend; forms display server validation errors from `ApiError.getFieldErrors()`.

### Error display

Loading, error, and not-found states via `components/ui/StateViews.tsx`. Submit errors shown inline on forms (`TicketForm`, `CommentSection`, detail update sections).

### Trade-offs

| Decision | Rationale |
|----------|-----------|
| No auth UI | Core exercise non-goal; user ids selected from seeded dropdowns |
| Local transition map duplicated from backend | Enables UX hints without coupling frontend to backend domain module |
| No frontend automated tests | Spec §7 mandates backend integration tests; UI verified manually ([ui-flow.md](./ui-flow.md)) |
| `GET /api/users` for dropdowns | Supporting endpoint; not listed in spec §6 but required for creator/assignee selection |

---

## Backend Design

### Request flow

```
HTTP Request
  → routes          (mount paths, wire controllers)
  → controllers     (parse params/body, call services, set status code)
  → services        (validation orchestration, business rules, state machine)
  → repositories    (Mongoose queries only)
  → models          (schemas, enums)
```

**Dependency rules:** Controllers do not import models directly. Services do not import Express types. Domain module has no Express or Mongoose dependencies.

### Endpoints (implemented)

| Method | Path | Service responsibility |
|--------|------|------------------------|
| GET | `/api/health` | Liveness check |
| GET | `/api/users` | Read-only seeded user list (UI support) |
| POST | `/api/tickets` | Create with defaults; validate user refs |
| GET | `/api/tickets` | List with `page`, `limit`, `q`, `status` |
| GET | `/api/tickets/:id` | Detail with populated users and comments |
| PATCH | `/api/tickets/:id` | Partial update; state machine on status change |
| POST | `/api/tickets/:ticketId/comments` | Create comment linked to ticket |

Contract detail: [api-contract.md](./api-contract.md). Note: list response shape is `{ data: TicketSummary[], pagination: { page, limit, total, totalPages } }`; JSON field for assignee is **`assignedTo`** (matches Mongoose schema, not `assignee`).

### State-machine enforcement

Pure domain module at `backend/src/domain/stateMachine.ts`:

| From | Allowed to |
|------|------------|
| Open | In Progress, Cancelled |
| In Progress | Resolved, Cancelled |
| Resolved | Closed |
| Closed | *(terminal — no outbound)* |
| Cancelled | *(terminal — no outbound)* |

`ticket.service.ts` calls `assertValidStatusTransition(current, next)` from `services/domainErrors.ts` **before** persisting a status change. Self-transitions and terminal outbound transitions are rejected.

Invalid transitions throw `InvalidTransitionError` → HTTP **400** with `error.code: INVALID_TRANSITION`. Failed transitions do not partially apply co-submitted field updates.

**Unit coverage:** 32 tests in `stateMachine.test.ts` (all valid paths, representative invalid paths, self-transitions, terminal states).

### Serializers

Mongoose `_id` is serialized as string **`id`** in API responses. User references are populated and returned as `UserSummary` objects (`id`, `name`, `email`, `role`). Ticket detail includes nested `comments` array.

### CORS

Explicit CORS configuration in `backend/src/app.ts` allows the Vite dev origin (`localhost:5173`) and includes **`PATCH`** in allowed methods. Required after observed preflight failures blocked status updates from the browser (see [debugging-notes.md](./debugging-notes.md)).

### Trade-offs

| Decision | Rationale |
|----------|-----------|
| Pure domain state machine | Testable without HTTP/Mongoose; single enforcement point |
| Repositories separate from services | Keeps Mongoose query logic isolated; services own orchestration |
| No delete endpoints | Avoids orphan-comment cascade decisions (spec §4.4 open item) |
| `verify:errors` script outside `npm test` | Supplementary envelope checks; not counted in 76-test suite |

---

## Database Design

Entity relationships and field definitions: [data-model.md](./data-model.md). Schema rationale: [docs/schema-decisions.md](./docs/schema-decisions.md).

### User (seed-only)

| Field | Type | Notes |
|-------|------|-------|
| `_id` | ObjectId | Serialized as `id` in API |
| `name` | string | Required |
| `email` | string | Unique index |
| `role` | enum | `Admin`, `Support Engineer`, `Agent` |

Created only via seed script. Three users: `admin@support.local`, `engineer@support.local`, `agent@support.local`.

### Ticket

| Field | Type | Default | Notes |
|-------|------|---------|-------|
| `title` | string | — | Required, non-empty |
| `description` | string | — | Required, non-empty |
| `status` | enum | `Open` | State machine controlled |
| `priority` | enum | `Medium` | `Low`, `Medium`, `High` |
| `createdBy` | ObjectId → User | — | Required ref |
| `assignedTo` | ObjectId → User | `null` | Optional; nullable on PATCH |
| `createdAt`, `updatedAt` | Date | auto | Mongoose timestamps |

### Comment

| Field | Type | Notes |
|-------|------|-------|
| `message` | string | Required, non-empty |
| `ticketId` | ObjectId → Ticket | Required ref |
| `createdBy` | ObjectId → User | Required ref |
| `createdAt` | Date | Auto; no `updatedAt` |

Comments fetched for ticket detail are sorted **ascending by `createdAt`** (oldest first) in `comment.repository.ts`.

### Indexes

| Collection | Index | Purpose |
|------------|-------|---------|
| users | `{ email: 1 }` unique | Email uniqueness |
| tickets | `{ status: 1 }` | Status filter |
| tickets | `{ createdBy: 1 }`, `{ assignedTo: 1 }` | User lookups |
| tickets | text on `title`, `description` | Keyword search (`q`) |
| comments | `{ ticketId: 1, createdAt: 1 }` | Comments by ticket |

### Referential integrity

Enforced in the **service layer** (`assertUserExists`, ticket existence checks), not via MongoDB foreign-key constraints.

### Database environments

| Environment | Default URI |
|-------------|-------------|
| Development | `mongodb://localhost:27017/support-tickets` |
| Integration tests | `mongodb://localhost:27017/support-tickets-test` (`TEST_MONGODB_URI`) |

---

## Validation Strategy

Backend validation is **authoritative** (spec §3.1). Frontend validation is supplementary UX only.

| Layer | Location | Responsibility |
|-------|----------|------------------|
| **Request validators** | `backend/src/validators/` | Custom TypeScript functions — required strings, enum values, ObjectId format, query params (`page`, `limit`, `q`, `status`) |
| **Mongoose schema** | `backend/src/models/` | Required fields, enum constraints, refs at persistence layer |
| **Service layer** | `backend/src/services/` | User/ticket existence; priority defaulting; state machine invocation; assignee clearing via `assignedTo: null` |
| **Frontend** | `frontend/src/utils/validation.ts`, form components | Pre-submit UX checks; displays server `details` on 400 |

**Validator modules:**

- `ticket.validator.ts` — create/update ticket body
- `comment.validator.ts` — comment body
- `query.validator.ts` — list query (`page` default 1, `limit` default 50, max 100)
- `param.validator.ts` — route id format
- `common.ts` — shared helpers (`isNonEmptyString`, `isValidEnum`, `throwIfValidationErrors`)

**Not used:** Zod or other schema-validation libraries — validators are hand-written TypeScript per TASK-004 design.

---

## Error Handling Strategy

Documented in [docs/error-handling.md](./docs/error-handling.md). Summary:

### Error envelope

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable summary",
    "details": [{ "field": "title", "message": "..." }]
  }
}
```

`details` omitted when empty. Success responses return resource bodies directly (200/201).

### HTTP mapping

| Scenario | HTTP | `error.code` |
|----------|------|--------------|
| Validation failure | 400 | `VALIDATION_ERROR` |
| Invalid status transition | 400 | `INVALID_TRANSITION` |
| Invalid user reference | 400 | `INVALID_USER_REFERENCE` |
| Malformed JSON | 400 | `BAD_REQUEST` |
| Resource not found | 404 | `NOT_FOUND` |
| Unknown route | 404 | `ROUTE_NOT_FOUND` |
| Unexpected error | 500 | `INTERNAL_ERROR` |

### Middleware chain

`jsonSyntaxErrorHandler` → route handlers (via `asyncHandler`) → `notFoundHandler` → `errorHandler`

Application errors (`backend/src/errors/AppError.ts` hierarchy) are thrown from services/validators and formatted uniformly by `errorHandler`.

### Atomic failure

When a PATCH includes both field updates and an invalid `status`, the service rejects the operation without persisting partial changes. Integration tests in `transitions.invalid.test.ts` verify pre/post GET status unchanged.

### Frontend consumption

`ApiError.fromResponse()` parses the envelope. Forms map `details` to per-field error messages. Users see `error.message` for transition failures and general errors.

---

## Testing Strategy Link

Full strategy: [test-strategy.md](./test-strategy.md)  
Results (documented run): [test-results.md](./test-results.md)  
AI testing prompts: [ai-prompts/testing.md](./ai-prompts/testing.md)

### Approach

| Layer | Location | Runner | Purpose |
|-------|----------|--------|---------|
| Domain unit | `backend/src/domain/stateMachine.test.ts` | Node `node:test` | Pure transition rules (32 tests) |
| Validator unit | `backend/src/validators/*.test.ts` | Node `node:test` | Input validation (11 tests) |
| Integration | `backend/src/test/integration/*.test.ts` | Node `node:test` + HTTP client | End-to-end API + MongoDB (33 tests) |

**Total:** 76 tests via `npm test` (requires MongoDB). Integration tests use a **real test database**, not mocked persistence (spec §7.1).

### Integration harness

- `backend/src/test/setup/register.ts` — test env and `TEST_MONGODB_URI`
- `backend/src/test/setup/testDb.ts` — connect, clear collections between suites
- `backend/src/test/setup/httpClient.ts` — HTTP requests against `createApp()`
- `backend/src/test/setup/fixtures.ts` — programmatic user/ticket creation
- `backend/src/test/setup/testContext.ts` — shared app + DB lifecycle

**Isolation:** `--test-concurrency=1` prevents parallel integration files from racing on the shared test database.

### Mandatory state-machine coverage

| Suite | Coverage |
|-------|----------|
| `transitions.valid.test.ts` | All five §5.2 transitions (`TC-TRANS-VALID-*`) |
| `transitions.invalid.test.ts` | Invalid paths, terminal outbound, unknown status (`TC-TRANS-INVALID-*`) |
| `tickets.integration.test.ts` | CRUD, comments, search, filter, validation |
| `persistence.test.ts` | Data survives disconnect/reconnect |

### Supplementary scripts (not in `npm test`)

| Command | Purpose |
|---------|---------|
| `npm run smoke:api -w backend` | Happy-path API smoke (requires MongoDB + seed) |
| `npm run verify:errors -w backend` | Error envelope spot checks |

### What is not tested automatically

- Frontend component/E2E flows (manual verification per [ui-flow.md](./ui-flow.md))
- Production deployment or authentication

---

## Design trade-offs summary

| Area | Choice | Trade-off |
|------|--------|-----------|
| Auth | None | Simpler Core scope; no role-based access control |
| Deletes | No API | Simpler data model; no cascade policy needed |
| State machine | Pure domain module | Extra layer, but highly testable and HTTP-agnostic |
| Validators | Custom TS functions | No Zod dependency; more manual maintenance |
| Types | Per-package definitions | No shared types package; enums must stay aligned manually |
| Tests | Backend only in CI command | UI regressions caught manually |
| `GET /users` | Added for UI | Extends spec §6 surface; documented as supporting endpoint |
