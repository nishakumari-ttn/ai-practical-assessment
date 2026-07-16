# Acceptance Criteria

**Project:** Support Ticket Management System  
**Source of truth:** [spec.md](./spec.md)  
**Purpose:** Define verifiable acceptance criteria for core features. Each criterion maps to backend API behavior, frontend UI behavior, and a test case identifier for traceability.

---

## How to Read This Document

| Column | Meaning |
|--------|---------|
| **AC ID** | Unique acceptance criterion identifier |
| **Backend API** | Endpoint(s) and expected HTTP behavior |
| **Frontend UI** | Observable user-facing behavior |
| **Test Case ID** | Suggested test identifier for automation or manual QA |

Spec references use section numbers from [spec.md](./spec.md).

---

## AC-001: Ticket Creation

**Spec reference:** §2.1, §4.2, §6.1

### User-Facing Behavior

- User opens a create-ticket form, enters title and description, optionally sets priority and assignee, selects a creator from seeded users, and submits.
- On success, user is shown the new ticket with status **Open**, priority **Medium** (if not specified), and creation timestamps.
- Created ticket appears in the ticket list.

### Backend Validation Rules

- `title` and `description` are required and MUST NOT be empty or whitespace-only.
- `createdBy` MUST reference a valid seeded user.
- `assignedTo`, if provided, MUST reference a valid seeded user.
- `priority`, if omitted, defaults to **Medium**; if provided, MUST be one of: `Low`, `Medium`, `High`.
- `status` MUST be set to **Open** on create; client MUST NOT override initial status to another value.
- Ticket MUST be persisted to MongoDB with `createdAt` and `updatedAt`.

### Error Scenarios

| Scenario | Expected Response |
|----------|-------------------|
| Missing or empty title | 400, validation error, no ticket created |
| Missing or empty description | 400, validation error, no ticket created |
| Invalid `createdBy` (unknown user) | 400, validation error, no ticket created |
| Invalid `assignedTo` (unknown user) | 400, validation error, no ticket created |
| Invalid priority value | 400, validation error, no ticket created |

### Test Expectations

- Happy path: POST with valid payload returns **201** and body includes `id`, `status: Open`, timestamps.
- Default priority: POST without priority returns ticket with `Medium`.
- Each error scenario returns **400** and no new record in database.

### Traceability Mapping

| AC ID | Backend API | Frontend UI | Test Case ID |
|-------|-------------|-------------|--------------|
| AC-001 | `POST /tickets` | Create form submission, success redirect or detail view | `TC-CREATE-001` (happy path) |
| AC-001 | `POST /tickets` | Inline validation feedback on empty fields | `TC-CREATE-002` (empty title) |
| AC-001 | `POST /tickets` | Error message displayed on API 400 | `TC-CREATE-003` (invalid user ref) |

---

## AC-002: Ticket Listing

**Spec reference:** §2.2, §6.1

### User-Facing Behavior

- User navigates to the ticket list and sees a summary of all tickets (or a paginated/default-limited subset).
- Each row shows at minimum: id, title, status, and created/updated timestamps.
- List refreshes to reflect newly created or updated tickets.

### Backend Validation Rules

- `GET /tickets` returns **200** with an array of ticket summaries.
- Response MUST NOT be unbounded; pagination or a documented default limit MUST apply.
- List items MUST include fields sufficient for summary display per §2.2.

### Error Scenarios

| Scenario | Expected Response |
|----------|-------------------|
| Server failure during list fetch | 500, error body, empty or stale UI with error message |

### Test Expectations

- List returns **200** with at least one ticket after seed/create operations.
- Each item contains id, title, status, createdAt, updatedAt.
- Default limit or pagination behavior is documented and verifiable.

### Traceability Mapping

| AC ID | Backend API | Frontend UI | Test Case ID |
|-------|-------------|-------------|--------------|
| AC-002 | `GET /tickets` | Ticket list page renders summary rows | `TC-LIST-001` |
| AC-002 | `GET /tickets` | Loading and error states handled | `TC-LIST-002` |

---

## AC-003: Ticket Detail View

**Spec reference:** §2.3, §4.2, §6.1

### User-Facing Behavior

- User selects a ticket from the list and views full ticket details: title, description, priority, status, assignee, creator, timestamps, and all associated comments.
- Comments display message, author, and creation time in chronological order (oldest-first or newest-first — documented at implementation).

### Backend Validation Rules

- `GET /tickets/:id` returns **200** with full ticket object and embedded or nested comments array.
- Ticket id MUST match an existing persisted record.

### Error Scenarios

| Scenario | Expected Response |
|----------|-------------------|
| Ticket id does not exist | 404, not-found error body |
| Malformed ticket id | 400 or 404 per implementation convention (documented) |

### Test Expectations

- Existing ticket returns **200** with all §4.2 fields and comments array.
- Unknown id returns **404**; UI shows not-found message.

### Traceability Mapping

| AC ID | Backend API | Frontend UI | Test Case ID |
|-------|-------------|-------------|--------------|
| AC-003 | `GET /tickets/:id` | Detail page shows ticket fields and comments | `TC-DETAIL-001` |
| AC-003 | `GET /tickets/:id` | Not-found page or message for invalid id | `TC-DETAIL-002` |

---

## AC-004: Ticket Update (Fields)

**Spec reference:** §2.4, §4.2, §6.1

### User-Facing Behavior

- User edits mutable fields (title, description, priority, assignee) on the detail or edit view and saves.
- Updated values are visible immediately on refresh or in-place update.
- `updatedAt` reflects the change.

### Backend Validation Rules

- `PATCH /tickets/:id` accepts mutable field updates.
- Title and description, if provided, MUST NOT be empty.
- Priority, if provided, MUST be a valid enum value.
- `assignedTo`, if provided, MUST reference a valid seeded user; null/absent may clear assignment per implementation docs.
- Non-status field updates MUST NOT bypass status state machine when status is also sent in the same request (see AC-005).

### Error Scenarios

| Scenario | Expected Response |
|----------|-------------------|
| Ticket not found | 404 |
| Empty title or description in patch | 400, no partial update persisted |
| Invalid priority | 400 |
| Invalid assignee user id | 400 |

### Test Expectations

- Valid patch returns **200** with updated fields persisted.
- Invalid field values return **400**; original values unchanged in database.

### Traceability Mapping

| AC ID | Backend API | Frontend UI | Test Case ID |
|-------|-------------|-------------|--------------|
| AC-004 | `PATCH /tickets/:id` | Edit form saves and displays updated fields | `TC-UPDATE-001` |
| AC-004 | `PATCH /tickets/:id` | Validation errors shown for empty title | `TC-UPDATE-002` |

---

## AC-005: Valid Ticket Status Transitions

**Spec reference:** §2.4, §5.2, §6.1, §7.1

### User-Facing Behavior

- User changes ticket status only to allowed next states (UI may disable or hide invalid options).
- After a successful transition, status badge and available actions update to reflect the new state.
- Full lifecycle example: Open → In Progress → Resolved → Closed.

### Backend Validation Rules

The backend MUST accept **only** the following transitions:

| From | To |
|------|-----|
| Open | In Progress |
| In Progress | Resolved |
| Resolved | Closed |
| Open | Cancelled |
| In Progress | Cancelled |

- Transition MUST be validated server-side via state machine logic (§5).
- On success, `status` and `updatedAt` MUST be persisted atomically with any co-submitted valid field updates.
- Self-transitions (same status) MUST be rejected unless explicitly documented as no-op (default: reject).

### Error Scenarios

None for valid transitions — all MUST succeed when ticket exists and current status matches `from` state.

### Test Expectations

For each valid transition row above:

- PATCH with `{ "status": "<to>" }` returns **200**.
- Subsequent `GET /tickets/:id` returns new status.
- Direct database or integration assertion confirms persisted status.

### Traceability Mapping

| AC ID | Backend API | Frontend UI | Test Case ID |
|-------|-------------|-------------|--------------|
| AC-005 | `PATCH /tickets/:id` | Status control allows Open → In Progress | `TC-TRANS-VALID-001` |
| AC-005 | `PATCH /tickets/:id` | Status control allows In Progress → Resolved | `TC-TRANS-VALID-002` |
| AC-005 | `PATCH /tickets/:id` | Status control allows Resolved → Closed | `TC-TRANS-VALID-003` |
| AC-005 | `PATCH /tickets/:id` | Status control allows Open → Cancelled | `TC-TRANS-VALID-004` |
| AC-005 | `PATCH /tickets/:id` | Status control allows In Progress → Cancelled | `TC-TRANS-VALID-005` |

---

## AC-006: Invalid Ticket Status Transitions

**Spec reference:** §2.4, §5.3, §6.3, §7.1

### User-Facing Behavior

- User attempts an disallowed status change (via UI or dev tools); application displays backend error message.
- Ticket status on screen remains unchanged after failed attempt.

### Backend Validation Rules

All transitions **not** listed in AC-005 MUST be rejected, including but not limited to:

| From | To | Reject |
|------|-----|--------|
| Open | Resolved | Yes |
| Open | Closed | Yes |
| In Progress | Open | Yes |
| In Progress | Closed | Yes |
| Resolved | Open | Yes |
| Resolved | In Progress | Yes |
| Resolved | Cancelled | Yes |
| Closed | Any | Yes |
| Cancelled | Any | Yes |
| Any | Unknown/invalid enum | Yes |

- Backend MUST return **400** with clear error indicating invalid transition.
- Backend MUST NOT persist status change or partial field updates when transition fails (§5.3).

### Error Scenarios

| Scenario | Expected Response |
|----------|-------------------|
| Any invalid transition above | 400, status unchanged in DB |
| Unknown status string in payload | 400, status unchanged |
| Transition from terminal state | 400, status unchanged |

### Test Expectations

- Each representative invalid path returns **400**.
- Pre- and post-request GET confirms status unchanged.
- Mandatory: at least one test each for outbound transitions from **Closed** and **Cancelled** (§7.1).

### Traceability Mapping

| AC ID | Backend API | Frontend UI | Test Case ID |
|-------|-------------|-------------|--------------|
| AC-006 | `PATCH /tickets/:id` | Error shown on disallowed transition | `TC-TRANS-INVALID-001` (Open → Closed) |
| AC-006 | `PATCH /tickets/:id` | Status unchanged after error | `TC-TRANS-INVALID-002` (Resolved → Open) |
| AC-006 | `PATCH /tickets/:id` | No actions from Closed | `TC-TRANS-INVALID-003` (Closed → Open) |
| AC-006 | `PATCH /tickets/:id` | No actions from Cancelled | `TC-TRANS-INVALID-004` (Cancelled → In Progress) |
| AC-006 | `PATCH /tickets/:id` | — | `TC-TRANS-INVALID-005` (unknown status value) |

---

## AC-007: Commenting

**Spec reference:** §2.5, §4.3, §6.2

### User-Facing Behavior

- User enters a comment message on the ticket detail page and submits.
- New comment appears in the comment list with author name and timestamp.
- Comment persists across page reloads.

### Backend Validation Rules

- `POST /tickets/:id/comments` requires non-empty `message`.
- `createdBy` MUST reference a valid seeded user.
- Ticket MUST exist at time of comment creation.
- Comment MUST be persisted and linked to ticket via `ticketId`.

### Error Scenarios

| Scenario | Expected Response |
|----------|-------------------|
| Empty or whitespace-only message | 400, no comment created |
| Ticket not found | 404, no comment created |
| Invalid `createdBy` user | 400, no comment created |

### Test Expectations

- Valid comment returns **201** with comment id and timestamps.
- Detail GET includes new comment after creation.
- Each error scenario returns appropriate 4xx; no orphan comment in database.

### Traceability Mapping

| AC ID | Backend API | Frontend UI | Test Case ID |
|-------|-------------|-------------|--------------|
| AC-007 | `POST /tickets/:id/comments` | Comment form adds to thread | `TC-COMMENT-001` |
| AC-007 | `POST /tickets/:id/comments` | Error on empty message | `TC-COMMENT-002` |
| AC-007 | `POST /tickets/:id/comments` | Error on missing ticket | `TC-COMMENT-003` |

---

## AC-008: Search by Keyword

**Spec reference:** §2.6, §6.1

### User-Facing Behavior

- User enters a search term on the ticket list; results narrow to tickets whose title or description contains the keyword.
- Search is case-insensitive (recommended per spec).
- Clearing search restores full list (subject to active status filter).

### Backend Validation Rules

- `GET /tickets?q=<keyword>` matches against **title** and **description**.
- Empty `q` returns unfiltered list (or default list behavior).
- Search MUST be executed server-side, not client-only filtering of a cached subset.

### Error Scenarios

| Scenario | Expected Response |
|----------|-------------------|
| No matches | 200, empty array |
| Special characters in query | 200, safe handling (no server error) |

### Test Expectations

- Ticket with unique word in title appears when `q` matches; excluded when `q` does not match.
- Match in description only also returns ticket.
- Case variant of keyword matches (if case-insensitivity implemented).

### Traceability Mapping

| AC ID | Backend API | Frontend UI | Test Case ID |
|-------|-------------|-------------|--------------|
| AC-008 | `GET /tickets?q=` | Search input filters list | `TC-SEARCH-001` (title match) |
| AC-008 | `GET /tickets?q=` | Results update on submit/debounce | `TC-SEARCH-002` (description match) |
| AC-008 | `GET /tickets?q=` | Empty state when no matches | `TC-SEARCH-003` |

---

## AC-009: Filter by Status

**Spec reference:** §2.7, §6.1

### User-Facing Behavior

- User selects one or more status values from a filter control on the ticket list.
- List displays only tickets in selected statuses.
- Filter may be combined with keyword search.

### Backend Validation Rules

- `GET /tickets?status=<value>` filters by status server-side.
- Valid values: `Open`, `In Progress`, `Resolved`, `Closed`, `Cancelled`.
- Multiple statuses supported via repeated param or comma-separated list (document at implementation).
- Invalid status value in query MUST return **400** (backend rejection).

### Error Scenarios

| Scenario | Expected Response |
|----------|-------------------|
| Invalid status enum in query | 400 |
| Valid status with zero tickets | 200, empty array |

### Test Expectations

- Filter `Open` returns only Open tickets.
- Combined `q` + `status` returns intersection of both criteria.
- Invalid status param returns **400**.

### Traceability Mapping

| AC ID | Backend API | Frontend UI | Test Case ID |
|-------|-------------|-------------|--------------|
| AC-009 | `GET /tickets?status=` | Status filter dropdown/checkboxes | `TC-FILTER-001` (single status) |
| AC-009 | `GET /tickets?status=&q=` | Combined search + filter | `TC-FILTER-002` |
| AC-009 | `GET /tickets?status=` | — | `TC-FILTER-003` (invalid status → 400) |

---

## AC-010: Data Persistence Across Application Restarts

**Spec reference:** §3.3, §7.2

### User-Facing Behavior

- User creates tickets and comments, stops the application and database container (or simulates restart), restarts, and finds all prior data intact.
- No data loss for tickets, comments, or seeded users after normal restart.

### Backend Validation Rules

- All tickets and comments MUST be stored in MongoDB, not in-memory collections.
- Reads after restart MUST return the same records by id.
- Seed users MUST remain available after restart without re-seed (unless documented reset workflow).

### Error Scenarios

| Scenario | Expected Response |
|----------|-------------------|
| Database unavailable on startup | Application fails gracefully with clear log/error; no silent data loss |
| Connection restored after restart | Previously persisted data readable |

### Test Expectations

- Integration test: create ticket + comment → stop app (or new connection) → start app → GET returns same data.
- Ticket count after restart equals count before restart.
- Status and comments unchanged after restart.

### Traceability Mapping

| AC ID | Backend API | Frontend UI | Test Case ID |
|-------|-------------|-------------|--------------|
| AC-010 | `POST`, `GET /tickets`, `GET /tickets/:id` | Data visible after browser refresh post-restart | `TC-PERSIST-001` (ticket survives restart) |
| AC-010 | `POST /tickets/:id/comments`, `GET /tickets/:id` | Comments visible after restart | `TC-PERSIST-002` |
| AC-010 | `GET /tickets` | List count consistent post-restart | `TC-PERSIST-003` |

---

## AC-011: Backend Rejection of Invalid Inputs (Cross-Cutting)

**Spec reference:** §3.1, §3.2, §6.3

### User-Facing Behavior

- User sees consistent, readable error messages for validation failures (not generic crashes).
- Form remains editable after error; previously valid data not corrupted in UI.

### Backend Validation Rules

All validation MUST occur on the backend (§3.1). Client-side checks are supplementary only.

| Input Surface | Rejected When |
|---------------|---------------|
| Create/update ticket | Missing required fields, empty strings, invalid enums, invalid user refs |
| Status transition | Not in AC-005 allowed set |
| Comment | Empty message, invalid user, missing ticket |
| List query | Invalid status filter value |

Error response contract:

- **400** — validation failure, invalid transition
- **404** — ticket not found
- **500** — unexpected server error
- Body MUST include human-readable `message` and be machine-parseable (§3.2).

### Error Scenarios

Consolidated rejection matrix (all MUST return 4xx/5xx as specified, never 2xx):

| Input | Result |
|-------|--------|
| Empty ticket title | 400 |
| Empty ticket description | 400 |
| Empty comment message | 400 |
| Invalid status transition | 400 |
| Unknown ticket id on GET/PATCH/comment | 404 |
| Invalid priority enum | 400 |
| Invalid status enum in filter | 400 |

### Test Expectations

- No invalid input scenario returns 200/201.
- Error response shape consistent across endpoints.
- Invalid transition does not partially update ticket (atomic failure).

### Traceability Mapping

| AC ID | Backend API | Frontend UI | Test Case ID |
|-------|-------------|-------------|--------------|
| AC-011 | All write endpoints | Error toast/banner on 400/404 | `TC-VALIDATION-001` |
| AC-011 | `PATCH /tickets/:id` | No status change on invalid transition | `TC-VALIDATION-002` |
| AC-011 | All endpoints | Consistent error message format | `TC-VALIDATION-003` |

---

## AC-012: Seeded Users (Reference Data)

**Spec reference:** §4.1

### User-Facing Behavior

- User selects from pre-populated users when creating tickets, assigning tickets, or authoring comments.
- No user registration, login, or user-management screens are present.

### Backend Validation Rules

- Users exist only via seed scripts; no public user CRUD API.
- Email unique constraint enforced in storage.
- Roles: `Admin`, `Support Engineer`, `Agent`.

### Error Scenarios

| Scenario | Expected Response |
|----------|-------------------|
| Reference to non-seeded user id on create/update/comment | 400 |

### Test Expectations

- Seed script produces at least one user per role (or documented subset).
- Ticket/comment creation with seeded user id succeeds.

### Traceability Mapping

| AC ID | Backend API | Frontend UI | Test Case ID |
|-------|-------------|-------------|--------------|
| AC-012 | Seed + `POST /tickets` | Creator/assignee dropdown populated | `TC-USER-001` |
| AC-012 | `POST /tickets/:id/comments` | Comment author selection | `TC-USER-002` |

---

## Master Traceability Index

| AC ID | Feature | Primary API | Primary Test Suite |
|-------|---------|-------------|-------------------|
| AC-001 | Ticket creation | `POST /tickets` | TC-CREATE-* |
| AC-002 | Ticket listing | `GET /tickets` | TC-LIST-* |
| AC-003 | Ticket detail | `GET /tickets/:id` | TC-DETAIL-* |
| AC-004 | Ticket field update | `PATCH /tickets/:id` | TC-UPDATE-* |
| AC-005 | Valid transitions | `PATCH /tickets/:id` | TC-TRANS-VALID-* |
| AC-006 | Invalid transitions | `PATCH /tickets/:id` | TC-TRANS-INVALID-* |
| AC-007 | Commenting | `POST /tickets/:id/comments` | TC-COMMENT-* |
| AC-008 | Keyword search | `GET /tickets?q=` | TC-SEARCH-* |
| AC-009 | Status filter | `GET /tickets?status=` | TC-FILTER-* |
| AC-010 | Persistence | All read/write APIs | TC-PERSIST-* |
| AC-011 | Invalid input rejection | All write APIs | TC-VALIDATION-* |
| AC-012 | Seeded users | Seed + reference on writes | TC-USER-* |

---

## References

- [spec.md](./spec.md) — requirements source
- [tasks.md](./tasks.md) — implementation task plan
- [project-context.md](./project-context.md) — constraints and success criteria
