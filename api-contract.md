# API Contract

**Normative spec:** [spec.md §6](./tool-specific/cursor-workflow/spec.md)  
**Error format:** [docs/error-handling.md](./docs/error-handling.md)  
**Implementation:** `backend/src/routes/`, controllers, validators

**Base URL:** `http://localhost:3001/api` (development)

---

## Common conventions

### Success responses

JSON body; appropriate HTTP status (200, 201).

### Error envelope

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message",
    "details": {}
  }
}
```

Common codes: `VALIDATION_ERROR` (400), `NOT_FOUND` (404), `INVALID_STATUS_TRANSITION` (409), `INTERNAL_ERROR` (500).

### Pagination (list tickets)

| Query | Type | Default | Max |
|-------|------|---------|-----|
| `page` | number | 1 | — |
| `limit` | number | 50 | 100 |
| `status` | enum | — | Open, In Progress, Resolved, Closed, Cancelled |
| `q` | string | — | Case-insensitive search in title + description |

---

## Endpoints

### GET /api/tickets

List tickets with optional filters and pagination.

**Response:** `{ tickets: Ticket[], pagination: { page, limit, total, totalPages } }`

---

### POST /api/tickets

Create ticket.

**Body:**

| Field | Required | Notes |
|-------|----------|-------|
| title | yes | Non-empty string |
| description | yes | Non-empty string |
| priority | no | Low \| Medium \| High; default Medium |
| createdBy | yes | Valid User ObjectId (seed user) |
| assignee | no | Valid User ObjectId or null |

**Response:** 201 + created ticket (status defaults to **Open**).

---

### GET /api/tickets/:id

Single ticket with populated creator/assignee and embedded or linked comment summary per implementation.

**Response:** 200 ticket object; 404 if not found.

---

### PATCH /api/tickets/:id

Partial update. Supports field updates and **status transitions** (validated by state machine).

**Body (subset):** `title`, `description`, `priority`, `assignee`, `status`

**Status transition:** Must follow valid transitions (see [requirements-analysis.md](./requirements-analysis.md)). Invalid → 409 `INVALID_STATUS_TRANSITION`.

---

### POST /api/tickets/:id/comments

Add comment to ticket.

**Body:**

| Field | Required |
|-------|----------|
| message | yes |
| createdBy | yes (User ObjectId) |

**Response:** 201 + comment; 404 if ticket missing.

---

### GET /api/users

Read-only list of seeded users (for assignee/creator selection in UI).

**Response:** `{ users: User[] }` — no POST/PATCH/DELETE.

---

## Ticket resource shape (representative)

```json
{
  "_id": "...",
  "title": "string",
  "description": "string",
  "status": "Open",
  "priority": "Medium",
  "createdBy": { "_id": "...", "name": "...", "email": "..." },
  "assignee": null,
  "createdAt": "ISO-8601",
  "updatedAt": "ISO-8601"
}
```

Exact population fields match Mongoose `.populate()` in repositories.

---

## Status enum

`Open` | `In Progress` | `Resolved` | `Closed` | `Cancelled`

Shared with frontend via `shared/` types.

---

## Manual verification scripts

| Script | Purpose |
|--------|---------|
| `npm run smoke:api -w backend` | Happy-path API smoke |
| `npm run verify:errors -w backend` | Sample error envelope responses |

Not part of `npm test` suite.

---

## Frontend integration

Frontend `VITE_API_URL` points to backend origin; CORS allows dev server origin with PATCH support.
