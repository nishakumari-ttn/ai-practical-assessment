# Engineering Specification

**Project:** Support Ticket Management System  
**Source of truth:** [project-context.md](./project-context.md)  
**Status:** Draft

---

## 1. Problem Statement

Internal support teams need a centralized system to record, track, and resolve support requests. Today, ad-hoc channels (email, chat, spreadsheets) make it difficult to know ticket status, assign ownership, or audit resolution history.

This system must provide persistent ticket management with a strictly enforced lifecycle. Status changes cannot be trusted if enforced only on the client; the backend must be the authority for all state transitions. The exercise also requires demonstrable traceability from requirements through implementation and tests.

---

## 2. Functional Requirements

### 2.1 Ticket Creation

- A client MUST be able to create a ticket with at minimum:
  - **Title** (required, non-empty)
  - **Description** (required, non-empty)
- New tickets MUST be created in status **Open**.
- The system MUST persist the ticket and return the created record including a stable identifier and timestamps.

### 2.2 Ticket Listing

- A client MUST be able to retrieve a list of tickets.
- The list SHOULD support pagination or a documented default limit to avoid unbounded responses.
- Each list item MUST expose fields sufficient for summary display (e.g., id, title, status, created/updated timestamps).

### 2.3 Ticket Detail View

- A client MUST be able to retrieve a single ticket by identifier.
- The detail response MUST include ticket fields and associated comments.
- Requests for a non-existent ticket MUST return an appropriate error response (see §3.2).

### 2.4 Ticket Update

- A client MUST be able to update mutable ticket fields (e.g., title, description).
- A client MUST be able to request a **status transition** as part of an update (or via a dedicated transition operation — see §6).
- Status changes MUST comply with the state machine defined in §5; invalid transitions MUST be rejected by the backend.
- Updates MUST persist and be reflected on subsequent reads.

### 2.5 Commenting

- A client MUST be able to add a comment to an existing ticket.
- Comments MUST be persisted and associated with the ticket.
- Comment creation on a non-existent ticket MUST fail with an appropriate error response.
- Comment message MUST be validated (required, non-empty).

### 2.6 Search by Keyword

- A client MUST be able to search tickets by keyword.
- Search MUST match against at least **title** and **description** (case-insensitivity recommended).
- Search MAY be combined with status filter (§2.7).

### 2.7 Filter by Status

- A client MUST be able to filter the ticket list (and/or search results) by one or more status values.
- Valid status values: `Open`, `In Progress`, `Resolved`, `Closed`, `Cancelled`.

---

## 3. Non-Functional Requirements

### 3.1 Validation at Backend

- All input validation (required fields, allowed enum values, state transitions) MUST occur on the backend.
- Client-side validation MAY exist for UX but MUST NOT be relied upon for correctness.

### 3.2 Clear Error Handling

- The API MUST return consistent, machine-readable error responses for:
  - Validation failures (e.g., missing title, empty comment)
  - Invalid status transitions
  - Resource not found
  - Unexpected server errors
- Error responses SHOULD include an HTTP status code, a human-readable message, and sufficient detail for clients to display actionable feedback.

### 3.3 Data Persistence Across Restarts

- All tickets and comments MUST be stored in MongoDB (per project-context tech assumptions).
- Data MUST survive application and database container restarts; no in-memory-only persistence for core entities.

---

## 4. Data Model

This section defines the logical entities, fields, constraints, and relationships for the Support Ticket Management System. Identifier types (UUID vs. integer) and storage mapping are left to implementation; behavior and constraints below are normative.

### 4.1 User (Seeded Only)

**Purpose**

- Represents internal support users.
- User management UI is **not** required.
- Records are created exclusively through database seed scripts during initialization.

**Fields**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | UUID / Integer | Yes | Unique identifier |
| name | String | Yes | Full name of the user |
| email | String | Yes | Unique email address |
| role | Enum | Yes | User role: `Admin`, `Support Engineer`, `Agent` |

**Constraints**

- Email MUST be unique across all users.
- Users MUST NOT be created, updated, or deleted through application UI or public API endpoints; seed scripts only.
- Users MAY be referenced as ticket assignees (`assignedTo`) and comment authors (`createdBy`).

Authentication remains optional per project non-goals; seeded users provide attribution and assignment without requiring a login flow in the initial exercise.

### 4.2 Ticket

**Purpose**

Represents a customer support issue tracked through its lifecycle from creation to closure or cancellation.

**Fields**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | UUID / Integer | Yes | Unique identifier |
| title | String | Yes | Short ticket summary |
| description | Text | Yes | Detailed issue description |
| priority | Enum | Yes | `Low`, `Medium`, `High` |
| status | Enum | Yes | `Open`, `In Progress`, `Resolved`, `Closed`, `Cancelled` |
| assignedTo | User | No | Assigned support engineer |
| createdBy | User | Yes | Ticket creator |
| createdAt | DateTime | Yes | Creation timestamp |
| updatedAt | DateTime | Yes | Last updated timestamp |

**Business Rules**

- Title and description are mandatory and MUST NOT be empty.
- Priority defaults to **Medium** when not explicitly provided at creation.
- Status defaults to **Open** on creation.
- Status transitions MUST follow the state machine defined in §5.
- Invalid status transitions MUST be rejected by the backend; no partial persistence of a failed transition.

**Relationships**

- Many Tickets MAY reference one User via `assignedTo` (optional assignment).
- One User MAY create many Tickets via `createdBy`.
- One Ticket MAY have many Comments.

### 4.3 Comment

**Purpose**

Stores discussion and activity related to a ticket.

**Fields**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | UUID / Integer | Yes | Unique identifier |
| ticketId | Ticket | Yes | Associated ticket |
| message | Text | Yes | Comment content |
| createdBy | User | Yes | Author of the comment |
| createdAt | DateTime | Yes | Creation timestamp |

**Constraints**

- Message MUST NOT be empty.
- A Comment MUST belong to an existing Ticket; creation against a non-existent ticket MUST fail.
- A Comment MUST reference a valid, seeded User as `createdBy`; comments without a valid author MUST NOT be persisted.

**Relationships**

- One Ticket has many Comments.
- One User MAY create many Comments.

### 4.4 Entity Relationship Summary

| Relationship | Cardinality | Description |
|--------------|-------------|-------------|
| User → Ticket (`createdBy`) | One-to-many | Each ticket is created by exactly one user; a user may create zero or many tickets. |
| User → Ticket (`assignedTo`) | One-to-many (optional) | A ticket may be assigned to at most one user at a time; a user may be assigned zero or many tickets. |
| Ticket → Comment | One-to-many | Each comment belongs to exactly one ticket; a ticket may have zero or many comments. |
| User → Comment (`createdBy`) | One-to-many | Each comment is authored by exactly one user; a user may author zero or many comments. |

Referential integrity (e.g., behavior when a referenced user or ticket does not exist) MUST be enforced at the application or persistence layer. Deletion semantics for tickets with existing comments MUST be defined at implementation time (cascade, restrict, or soft-delete).

---

## 5. Ticket Status State Machine

### 5.1 States

| State         | Description                                      |
|---------------|--------------------------------------------------|
| Open          | Newly created; not yet being worked              |
| In Progress   | Actively being handled                           |
| Resolved      | Work complete; pending confirmation/closure      |
| Closed        | Terminal; ticket fully completed                 |
| Cancelled     | Terminal; ticket withdrawn or no longer needed   |

**Terminal states:** `Closed`, `Cancelled` — no further status transitions permitted.

### 5.2 Valid Transitions

| From          | To            |
|---------------|---------------|
| Open          | In Progress   |
| In Progress   | Resolved      |
| Resolved      | Closed        |
| Open          | Cancelled     |
| In Progress   | Cancelled     |

### 5.3 Invalid Transitions

All transitions not listed in §5.2 are **invalid**. Examples include but are not limited to:

- Open → Resolved, Open → Closed
- In Progress → Open, In Progress → Closed
- Resolved → Open, Resolved → In Progress, Resolved → Cancelled
- Any transition from **Closed** or **Cancelled**
- Self-transitions (e.g., Open → Open)
- Transitions to or from undefined status values

**The backend MUST reject invalid transitions** with an error response. The backend MUST NOT apply partial updates when a status transition fails.

---

## 6. API-Level Expectations

No implementation is prescribed here; the following defines the contract surface the system MUST expose.

### 6.1 Tickets

| Method | Path                    | Purpose                                      |
|--------|-------------------------|----------------------------------------------|
| POST   | `/tickets`              | Create ticket (status defaults to Open)      |
| GET    | `/tickets`              | List tickets; supports `status`, `q` (search) query params |
| GET    | `/tickets/:id`          | Get ticket detail including comments         |
| PATCH  | `/tickets/:id`          | Update ticket fields and/or request status transition |

**Query parameters (GET `/tickets`):**

- `status` — filter by one or more statuses
- `q` — keyword search across title and description

**PATCH behavior:**

- MUST validate all fields and status transitions server-side
- MUST return the updated ticket on success
- MUST return 4xx with clear error body on validation or transition failure

### 6.2 Comments

| Method | Path                          | Purpose                |
|--------|-------------------------------|------------------------|
| POST   | `/tickets/:id/comments`       | Add comment to ticket  |

### 6.3 Response Conventions

- **201** — resource created (ticket, comment)
- **200** — successful read or update
- **400** — validation error or invalid state transition
- **404** — ticket not found
- **500** — unexpected server error

Payload shapes (JSON field names, nesting of comments in detail view) to be fixed in API design docs or OpenAPI at implementation time.

---

## 7. Testing Requirements

### 7.1 Integration Tests (Mandatory)

Integration tests MUST cover the ticket status state machine end-to-end against a real or test MongoDB instance (not mocks for persistence layer).

**Valid transitions — MUST pass:**

- Open → In Progress
- In Progress → Resolved
- Resolved → Closed
- Open → Cancelled
- In Progress → Cancelled

Each test MUST assert: success response, persisted status matches expected value, subsequent GET returns updated state.

**Invalid transitions — MUST fail:**

- At least one test per terminal state proving no outbound transitions (Closed, Cancelled)
- Representative invalid paths (e.g., Open → Closed, Resolved → Open, In Progress → Open)
- Invalid or unknown status values in request payload

Each invalid test MUST assert: appropriate 4xx response, ticket status unchanged in database.

### 7.2 Additional Test Coverage (Recommended)

- Ticket CRUD happy paths and not-found cases
- Comment creation and association with ticket
- Search and filter behavior
- Validation errors for empty title, description, or comment message
- Data persistence: create ticket, restart app (or new connection), verify data still readable

### 7.3 Traceability

Tests SHOULD reference requirement sections (e.g., FR-2.4, §5.2) in descriptions or test names to maintain requirements → tests traceability per project success criteria.

---

## References

- [project-context.md](./project-context.md) — business context, constraints, tech stack, non-goals
