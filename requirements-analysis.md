# Requirement Analysis

**Sources:** [project-context.md](./tool-specific/cursor-workflow/project-context.md), [spec.md](./tool-specific/cursor-workflow/spec.md), [acceptance-criteria.md](./tool-specific/cursor-workflow/acceptance-criteria.md), [tasks.md](./tool-specific/cursor-workflow/tasks.md)

---

## Selected Project Option

**Support Ticket Management System — Core tier**

An internal full-stack application for recording, tracking, and resolving support requests. The exercise also requires demonstrating AI-assisted engineering across the SDLC with traceability from requirements through tests.

**In scope (Core):** React frontend, Node.js/Express backend, MongoDB persistence, backend-enforced ticket lifecycle, REST API, seed-only users, keyword search, status filtering, comments, and mandatory integration tests for valid and invalid status transitions.

**Out of scope (non-goals per project-context):** Authentication/login UI, production deployment, user-management CRUD, and Stretch-tier features not defined in the Core specification.

---

## My Understanding 

The business problem is fragmented support tracking—teams cannot reliably see ticket status, ownership, or resolution history when requests live in email, chat, or spreadsheets. The system must centralize tickets in a persistent store and enforce a strict lifecycle so status cannot be changed by UI manipulation alone.

At a high level, three entities drive the domain:

- **Users** exist only as seeded reference data (creator, assignee, comment author). There is no login or user administration.
- **Tickets** represent support issues moving through Open → In Progress → Resolved → Closed, with cancellation allowed from Open or In Progress. Closed and Cancelled are terminal.
- **Comments** provide an audit trail of discussion on a ticket.

The frontend is a consumer of a REST API: it presents list, detail, create, update, search, filter, and comment workflows. It may guide users toward valid next statuses, but **the backend is the sole authority** for validation, transitions, and persistence. Any invalid request must fail with a clear error and leave stored state unchanged.

Testing is not optional for lifecycle rules. Integration tests against a real MongoDB instance must prove all five valid transitions succeed and representative invalid transitions (including outbound attempts from terminal states) are rejected without mutating the database.

---

## Functional Requirements

*Explicit requirements from spec §2, §4, §5, and §6. Mapped to acceptance criteria AC-001–AC-012.*

### Data entities (spec §4)

| Entity | Purpose | Key fields / rules |
|--------|---------|-------------------|
| **User** | Seeded internal staff | `name`, unique `email`, `role` (`Admin`, `Support Engineer`, `Agent`). No user CRUD via API or UI. |
| **Ticket** | Support issue lifecycle | Required `title`, `description`, `createdBy`; optional `assignedTo`; `priority` (`Low`, `Medium`, `High`, default **Medium**); `status` (default **Open**); timestamps. |
| **Comment** | Ticket discussion | Required `message`, `ticketId`, `createdBy`; must reference an existing ticket and seeded user. |

### Ticket workflows (spec §2, §6)

| ID | Requirement | Acceptance criteria |
|----|-------------|-------------------|
| FR-2.1 | **Create ticket** with non-empty title and description; new tickets start as **Open**; return stable id and timestamps. | AC-001 |
| FR-2.2 | **List tickets** with summary fields (id, title, status, timestamps); bounded via pagination or documented default limit. | AC-002 |
| FR-2.3 | **View ticket detail** including all ticket fields and associated comments; 404 for missing ticket. | AC-003 |
| FR-2.4 | **Update ticket** mutable fields (title, description, priority, assignee) and request status transitions via PATCH; updates must persist. | AC-004, AC-005, AC-006 |
| FR-2.5 | **Add comments** to existing tickets; non-empty message; fail if ticket does not exist. | AC-007 |
| FR-2.6 | **Search by keyword** (`q`) across title and description (case-insensitivity recommended); server-side execution. | AC-008 |
| FR-2.7 | **Filter by status** on list/search; valid values: Open, In Progress, Resolved, Closed, Cancelled. | AC-009 |

### Status state machine (spec §5) — backend-enforced

**Valid transitions only:**

| From | To |
|------|-----|
| Open | In Progress |
| In Progress | Resolved |
| Resolved | Closed |
| Open | Cancelled |
| In Progress | Cancelled |

All other transitions are invalid, including self-transitions and any change from **Closed** or **Cancelled**. Failed transitions must not partially persist (spec §5.3).

### API surface (spec §6)

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/tickets` | Create ticket |
| GET | `/tickets` | List; supports `q`, `status`, pagination |
| GET | `/tickets/:id` | Detail with comments |
| PATCH | `/tickets/:id` | Update fields and/or status |
| POST | `/tickets/:ticketId/comments` | Add comment |

Expected HTTP semantics: **201** create, **200** read/update success, **400** validation or invalid transition, **404** not found, **500** unexpected error.

### Seeded users (spec §4.1, AC-012)

Users are created only via seed scripts. Ticket and comment operations must reference valid seeded user ids for `createdBy`, `assignedTo`, and comment authors.

### Testing requirements (spec §7) — mandatory

| Requirement | Detail |
|-------------|--------|
| **Valid transitions** | Integration tests for all five §5.2 transitions; assert success, persisted status, and GET reflects change. |
| **Invalid transitions** | Tests for representative invalid paths; at least one outbound attempt per terminal state (Closed, Cancelled); assert 4xx and unchanged DB status. |
| **Additional coverage (recommended)** | CRUD, comments, search/filter, validation errors, persistence across restart. |
| **Traceability** | Test names/descriptions should reference spec sections and AC/TC ids (§7.3). |

### Frontend vs backend responsibilities

| Layer | Responsibility |
|-------|----------------|
| **Backend** | Validate all inputs; enforce state machine; persist to MongoDB; execute search/filter server-side; return consistent error envelope; reject invalid operations atomically. |
| **Frontend** | Present list, detail, create, update, search, filter, and comment UI; call REST API; optional client-side validation for UX; display API errors; may hide or disable invalid status options but must handle backend rejection (e.g., 400 on invalid transition). |

---

## Non-Functional Requirements

*Explicit requirements from spec §3 and project-context mandatory constraints.*

| ID | Requirement | Notes |
|----|-------------|-------|
| NFR-3.1 | **Backend validation authority** | All required fields, enums, user references, and transitions validated server-side. Client validation is supplementary only. |
| NFR-3.2 | **Consistent error handling** | Machine-readable errors for validation failures, invalid transitions, not-found, and server errors; human-readable messages for UI display. |
| NFR-3.3 | **MongoDB persistence** | Tickets and comments stored in MongoDB; data survives application and database restarts (AC-010). |
| NFR-FULLSTACK | **Full stack delivery** | Frontend + backend + database (project-context mandatory constraint). |
| NFR-TRACE | **Requirements traceability** | Requirements → tasks → acceptance criteria → tests (project-context success criteria; TASK-010). |

---

## Assumptions

*Reasonable implementation choices not fully prescribed by the specification. These reflect decisions documented during the project; they are not additional requirements.*

| Area | Assumption |
|------|------------|
| **Identifiers** | MongoDB ObjectId serialized as string `id` in JSON (spec allows UUID or integer). |
| **API prefix** | All endpoints mounted under `/api` (TASK-003 architecture). |
| **List pagination** | Default page size 50, maximum 100, with `page` and `limit` query parameters (spec §2.2 SHOULD bound responses). |
| **Status filter format** | Multiple statuses via repeated `status` query parameter or comma-separated list (AC-009 leaves format to implementation). |
| **Ticket deletion** | No delete endpoints; restrict semantics avoid orphan comments (spec §4.4 open item). |
| **Self-transitions** | Rejected (AC-005 default: reject unless explicitly documented as no-op). |
| **Invalid transition HTTP status** | 400 with error code such as `INVALID_TRANSITION` (spec §6.3). |
| **Tech stack** | React frontend, Node.js + Express backend, MongoDB with Mongoose (project-context; versions pinned in package manifests). |
| **Authentication** | Omitted for Core exercise; seeded user ids passed in request bodies and selected in UI dropdowns. |
| **Comment ordering** | Chronological display on detail view (oldest-first or newest-first—implementation documents the choice). |
| **Test database** | Integration tests use a separate MongoDB database from development data. |

---

## Clarifications (questions for a product owner)

*Ambiguities in or between specification documents that would benefit from product-owner confirmation before extending beyond Core.*

1. **Ticket deletion:** Spec §4.4 requires deletion semantics to be defined (cascade, restrict, soft-delete). For Core, is *no delete API* acceptable, or should support staff be able to withdraw tickets beyond cancellation?

2. **Comment sort order:** AC-003 allows oldest-first or newest-first. Which is preferred for support staff reading ticket history?

3. **Self-transitions:** If a PATCH sends the current status unchanged, should the API accept it as a no-op or reject it? AC-005 defaults to reject.

4. **Concurrent updates:** If two users PATCH the same ticket simultaneously (e.g., both transition from Open), should last-write-wins apply, or is optimistic locking required?

5. **Assignee clearing:** When updating `assignedTo`, should sending `null` explicitly unassign a ticket, or is omission required to leave assignee unchanged?

6. **Search behavior:** Should partial-word matching, stemming, or multi-word AND/OR logic be supported, or is simple substring match on title/description sufficient?

7. **Malformed resource ids:** Should invalid id format return **400** or **404**? AC-003 notes either is acceptable if documented.

8. **Status on create:** AC-001 states clients must not override initial status. Should the API reject a create payload that includes `status`, or silently ignore it?

9. **Audit trail for status changes:** Comments capture discussion, but spec does not require a dedicated status-change history. Is a comment-per-transition audit log a future requirement?

10. **User listing for UI:** Spec does not define a `GET /users` endpoint, yet dropdowns need seeded users. Is a read-only users list endpoint in scope for Core?

---

## Edge Cases

*Important failure scenarios and boundary conditions derived from spec §5.3, acceptance criteria, and domain rules.*

### State machine

| Scenario | Expected behavior |
|----------|-------------------|
| Open → Closed (skip workflow) | Reject; status unchanged |
| Resolved → Cancelled | Reject; Resolved may only go to Closed |
| In Progress → Open (reopen) | Reject |
| Closed → any status | Reject; terminal state |
| Cancelled → any status | Reject; terminal state |
| Same status → same status (self-transition) | Reject (per AC-005 default) |
| Unknown/invalid status enum in PATCH | Reject with 400; status unchanged |
| Valid transition on non-existent ticket | 404; no state change |
| PATCH with valid field updates + invalid status in same request | Entire update must fail atomically; status and fields unchanged (§5.3, AC-006) |

### Validation and references

| Scenario | Expected behavior |
|----------|-------------------|
| Empty or whitespace-only title, description, or comment | 400; no record created/updated |
| `createdBy`, `assignedTo`, or comment author references unknown user id | 400 |
| Comment on deleted/non-existent ticket | 404; no comment persisted |
| Invalid `priority` or filter `status` enum | 400 |
| Client attempts to set non-Open status on ticket create | 400 or ignore per implementation (AC-001: must not allow override) |

### Search and filter

| Scenario | Expected behavior |
|----------|-------------------|
| `q` matches no tickets | 200 with empty result set |
| `q` with special characters | Safe handling; no server error (AC-008) |
| Combined `q` + `status` | Intersection of both criteria (AC-009) |
| Invalid `status` query value | 400 (AC-009) |
| Unbounded list request | Bounded by pagination/default limit (§2.2) |

### Persistence and infrastructure

| Scenario | Expected behavior |
|----------|-------------------|
| Application restart after create/update | Tickets, comments, and seeded users still readable (AC-010) |
| MongoDB unavailable at startup | Fail gracefully; no silent in-memory fallback (§3.3) |
| Integration test parallel runs against shared DB | Risk of flaky tests; test isolation strategy required (TASK-008) |

### Frontend/backend boundary

| Scenario | Expected behavior |
|----------|-------------------|
| User bypasses UI and sends invalid transition via API | Backend rejects; DB unchanged |
| Frontend shows only valid next statuses but user forces invalid request | Backend error displayed; UI reflects unchanged status after refresh |
| Client-side validation passes but server rejects | UI must display server error; no optimistic status update persisted locally as truth |

---

## Requirement gaps identified

| Gap | Source | Impact |
|-----|--------|--------|
| No explicit `GET /users` in spec §6 | Spec API table vs UI need for dropdowns | Implementation added read-only users list; not in original §6 contract—clarify if normative for Core. |
| Deletion semantics undefined | Spec §4.4 | Core assumes restrict (no delete); product may want explicit soft-delete later. |
| No authentication model | Project-context non-goal | Acceptable for exercise; production would need auth and authorization rules. |
| No frontend automated tests required | Spec §7 focuses on backend integration | UI flows verified manually per TASK-007; regression risk on frontend-only changes. |
| Stretch tier not specified in workflow docs | Assessment vs spec | Core requirements fully defined; Stretch features (if any) are outside current spec scope. |
