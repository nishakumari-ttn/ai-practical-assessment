# UI Flow

**Implementation:** `frontend/src/`  
**Routes:** React Router  
**Spec reference:** [spec.md §2](./tool-specific/cursor-workflow/spec.md), AC-007–AC-010

---

## Route map

| Path | Page | Purpose |
|------|------|---------|
| `/` | Redirect or tickets list | Entry |
| `/tickets` | Ticket list | Browse, search, filter |
| `/tickets/new` | Create ticket | Form submission |
| `/tickets/:id` | Ticket detail | View, update, comment, transition status |

---

## Flow 1 — List tickets

```mermaid
flowchart LR
  A[Open /tickets] --> B[Fetch GET /api/tickets]
  B --> C[Render table/cards]
  C --> D{User filters?}
  D -->|status| E[Refetch with status param]
  D -->|search q| F[Refetch with q param]
  E --> C
  F --> C
  C --> G[Click row → /tickets/:id]
```

**UX:** Pagination controls if implemented; default limit 50 per API.

---

## Flow 2 — Create ticket

1. Navigate to `/tickets/new`
2. User enters title, description; optional priority, assignee (from seeded users via `GET /api/users`)
3. Select creator (`createdBy`) — typically fixed or selected from users list
4. Submit → `POST /api/tickets`
5. On success → redirect to detail or list; on validation error → show API error message

**Default status:** Open (set by backend, not form field).

---

## Flow 3 — Ticket detail & update

1. `GET /api/tickets/:id` loads ticket + comments
2. User may edit title, description, priority, assignee → `PATCH /api/tickets/:id`
3. **Status change:** UI offers only transitions valid from current status (client hint); `PATCH` with new `status`
4. If backend rejects transition → display 409 error from envelope

Valid transition matrix matches [requirements-analysis.md](./requirements-analysis.md).

---

## Flow 4 — Add comment

1. On detail page, user enters message and author (`createdBy`)
2. Submit → `POST /api/tickets/:id/comments`
3. Append comment to list on success; show validation errors on failure

Comments are append-only in UI (no edit/delete per spec scope).

---

## Error handling (frontend)

- API client parses `{ error: { code, message, details } }`
- Display `message` to user for 400/404/409
- Network failures: generic connection error

Backend remains authoritative; frontend does not silently coerce invalid transitions.

---

## Dev setup

| Service | URL |
|---------|-----|
| Frontend (Vite) | `http://localhost:5173` |
| Backend API | `http://localhost:3001/api` |

Environment: `VITE_API_URL` in frontend `.env` (see README).

---

## Testing coverage gap

No automated frontend or E2E tests. UI flows verified manually during TASK-007 development. Backend integration tests cover API behavior that underpins these flows.

See [test-strategy.md](./test-strategy.md).
