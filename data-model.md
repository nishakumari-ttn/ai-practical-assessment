# Data Model

**Schema decisions:** [docs/schema-decisions.md](./docs/schema-decisions.md)  
**Mongoose models:** `backend/src/models/`  
**Shared enums:** `shared/src/` (status, priority)

---

## Entity relationship

```mermaid
erDiagram
  User ||--o{ Ticket : creates
  User ||--o{ Ticket : assigned_to
  User ||--o{ Comment : writes
  Ticket ||--o{ Comment : has
```

---

## User

| Field | Type | Notes |
|-------|------|-------|
| `_id` | ObjectId | Auto |
| `name` | string | Required |
| `email` | string | Required, unique in seed |
| `role` | string | e.g. agent, admin (seed data) |

**Lifecycle:** Created only via `npm run seed -w backend`. No user CRUD API.

**Seed users (3):** defined in backend seed script — used as `createdBy` / `assignee` / comment authors.

---

## Ticket

| Field | Type | Default | Notes |
|-------|------|---------|-------|
| `_id` | ObjectId | auto | |
| `title` | string | — | Required, trimmed |
| `description` | string | — | Required |
| `status` | enum | `Open` | See status machine |
| `priority` | enum | `Medium` | Low, Medium, High |
| `createdBy` | ObjectId → User | — | Required ref |
| `assignee` | ObjectId → User | null | Optional ref |
| `createdAt` | Date | auto | timestamps |
| `updatedAt` | Date | auto | timestamps |

**Indexes / search:** Title and description indexed or queried for `q` filter (see schema-decisions).

**Deletion:** No delete endpoint; documents persist for audit trail.

---

## Comment

| Field | Type | Notes |
|-------|------|-------|
| `_id` | ObjectId | Auto |
| `message` | string | Required |
| `ticketId` | ObjectId → Ticket | Required ref |
| `createdBy` | ObjectId → User | Required ref |
| `createdAt` | Date | Auto timestamp |

**Ordering:** Typically sorted ascending by `createdAt` on detail fetch.

---

## Status lifecycle (data perspective)

```
Open → In Progress → Resolved → Closed
  ↘         ↘
 Cancelled  Cancelled
```

Terminal states: **Closed**, **Cancelled** — no further status changes persisted.

---

## Database configuration

| Environment | URI (default) |
|-------------|---------------|
| Development | `mongodb://localhost:27017/support-tickets` |
| Test | `mongodb://localhost:27017/support-tickets-test` (`TEST_MONGODB_URI`) |

Connection: `backend/src/config/database.ts` — supports optional URI override for tests.

---

## Type sharing

Frontend and backend import ticket status/priority types from `shared/` workspace to avoid drift between UI labels and API enums.

---

## Assessment structure note

Assessment template may expect a root `database/` folder. In this repository, **all persistence artifacts live under `backend/src/models/`** and `docs/schema-decisions.md` rather than a separate top-level package.
