# Engineering Task Plan

**Project:** Support Ticket Management System  
**Source of truth:** [spec.md](./spec.md) | [project-context.md](./project-context.md)  
**Workflow:** Spec-driven, AI-assisted development — each task begins from spec sections, produces reviewable deliverables, and records decisions for traceability.

---

## How to Use This Document

1. Execute tasks in order unless dependencies allow parallel work (noted per task).
2. Before starting a task, cite the relevant **Spec References** in your AI prompt or work log.
3. Mark a task complete only when all **Completion Criteria** are met.
4. Link commits, PRs, and test names back to **Task ID** and spec sections.

---

## Task Overview

| Task ID | Task Name | Spec References | Depends On |
|---------|-----------|-----------------|------------|
| TASK-001 | Repository Setup | §3.3, project-context | — |
| TASK-002 | MongoDB Configuration, Models & Seed Data | §4, §3.3 | TASK-001 |
| TASK-003 | Backend Architecture | §3, §6 | TASK-001, TASK-002 |
| TASK-004 | Error Handling & Validation Strategy | §3.1, §3.2, §6.3 | TASK-003 |
| TASK-005 | Ticket State Machine Enforcement | §5, §4.2 | TASK-002, TASK-004 |
| TASK-006 | Backend API Implementation | §2, §4, §5, §6 | TASK-002–TASK-005 |
| TASK-007 | Frontend Pages & Components | §2, §3.1, §6 | TASK-006 |
| TASK-008 | Integration & Unit Testing | §5, §7 | TASK-006, TASK-007 |
| TASK-009 | README & Setup Instructions | §3.3, project-context | TASK-001–TASK-008 |
| TASK-010 | Prompt History & AI Documentation | project-context, §7.3 | TASK-001–TASK-009 |

---

## TASK-001: Repository Setup

**Objective:** Establish a monorepo or multi-package project structure that supports frontend, backend, database, and test execution from a single workspace.

**Task Description:** Initialize the Support Ticket Management System repository with separate frontend (React + Vite + TypeScript) and backend (Node.js + Express + TypeScript) packages, shared environment configuration patterns, and scripts for local development. Configure linting, formatting, and ignore rules consistent with the assumed tech stack. Document the folder layout in a brief architecture note within the repo (not a substitute for TASK-009 README).

**Expected Output:** A cloneable repository where `npm install` (or equivalent) succeeds in each package, development servers can be started independently, and MongoDB connection settings are externalized via environment variables.

**Dependencies:** None

**Deliverables:**
- Root repository with `frontend/` and `backend/` directories
- Package manifests with pinned dependency versions
- TypeScript, ESLint, and Prettier configuration
- Environment variable templates (e.g., `.env.example`) without secrets
- Base `.gitignore` excluding `node_modules`, `.env`, and build artifacts
- Shared configuration (e.g., `shared/eslint/`)
- Initial commit-ready structure aligned with project-context tech assumptions

**Completion Criteria:**
- [ ] Repository clones and installs dependencies without errors
- [ ] Frontend and backend each expose a documented dev start command
- [ ] MongoDB connection URL is configurable via environment variable
- [ ] No application secrets committed to version control
- [ ] Folder structure is documented for downstream tasks

**Spec References:** §3.3 (persistence infrastructure), [project-context.md](./project-context.md) (tech stack)

**AI Workflow Note:** Prompt AI with project-context and spec §3.3; request scaffolding only — no business logic yet.

---

## TASK-002: MongoDB Configuration, Models & Seed Data

**Objective:** Configure MongoDB persistence, implement Mongoose models for User, Ticket, and Comment, and create seed data for internal users.

**Task Description:** Establish MongoDB connection logic and implement Mongoose schemas for User, Ticket, and Comment with fields, enums, indexes, and referential constraints described in spec §4. Create a seed script that inserts internal support users (`Admin`, `Support Engineer`, `Agent`) with unique emails. Users are seed-only — no user-management API or UI. Document index choices (e.g., unique email, ticket status for filtering) and ticket–comment ownership rules.

**Expected Output:** Runnable connection and seed commands that initialize the database, populate users, and leave models ready for service and API layers.

**Dependencies:** TASK-001

**Deliverables:**
- MongoDB connection module using `MONGODB_URI` from environment
- Mongoose models for User (§4.1), Ticket (§4.2), Comment (§4.3)
- Unique constraint on User email
- Seed script creating representative users for assignment and comment attribution
- Documented default values: Ticket `priority` → Medium, `status` → Open
- Brief schema decision log (identifier type chosen, relationship storage approach)

**Completion Criteria:**
- [ ] Application connects to MongoDB successfully on startup
- [ ] All §4 fields are represented in models with correct required/optional semantics
- [ ] Seed script is idempotent or documented as reset-and-seed
- [ ] Seeded users exist and can be referenced by `createdBy` and `assignedTo`
- [ ] Data persists after database container restart (§3.3)
- [ ] No user CRUD endpoints or UI introduced (§4.1 constraint)

**Spec References:** §4.1–§4.4, §3.3

**AI Workflow Note:** Provide spec §4 tables to AI; validate output against entity relationship summary before applying.

---

## TASK-003: Backend Architecture

**Objective:** Establish backend folder structure and architectural layers before feature implementation, aligned with clean architecture and spec §6 API expectations.

**Task Description:** Organize the Express application into a maintainable layered structure separating routing, controllers, services, and configuration. Define module boundaries, naming conventions, and dependency direction (routes → controllers → services → models). Wire the Express app skeleton with placeholder router mounts and shared middleware hooks (without implementing feature endpoints). Document the architecture for downstream tasks.

**Expected Output:** A structured backend codebase with clear separation of concerns, ready for error handling (TASK-004), state machine integration (TASK-005), and API implementation (TASK-006).

**Dependencies:** TASK-001, TASK-002

**Deliverables:**
- Folder structure, e.g.:
  - `src/routes/` — route definitions and HTTP mounting
  - `src/controllers/` — request/response handling
  - `src/services/` — business logic orchestration
  - `src/models/` — Mongoose models (from TASK-002)
  - `src/config/` — environment and app configuration
  - `src/middleware/` — shared middleware hooks (stubs for TASK-004)
  - `src/domain/` — placeholder for state machine (TASK-005)
- Express app factory or bootstrap refactored from TASK-001 scaffold
- API router prefix (e.g., `/api`) documented and mounted
- Architecture decision note in `docs/` describing layer responsibilities and call flow
- TypeScript path aliases or import conventions (if adopted)

**Completion Criteria:**
- [ ] Backend follows routes → controllers → services → models separation
- [ ] No feature business logic or ticket/comment endpoints implemented yet
- [ ] Express app starts and connects to MongoDB (TASK-002)
- [ ] Layer responsibilities documented for TASK-004–TASK-006 implementers
- [ ] Structure aligns with spec §6 endpoint surface (mount points ready)

**Spec References:** §3 (non-functional foundations), §6 (API-level expectations)

**AI Workflow Note:** Request architecture scaffolding only; cite spec §6 for planned endpoint groups without implementing handlers.

---

## TASK-004: Error Handling & Validation Strategy

**Objective:** Define and implement a consistent, backend-authoritative error response and validation contract before API endpoints are built.

**Task Description:** Design and implement the application-wide error handling approach: HTTP status code mapping, JSON error body shape, validation error structure, and logging conventions. Cover all error categories in spec §3.2 — validation failures, invalid state transitions, not-found resources, and unexpected server errors. Integrate shared middleware and validation utilities into the Express app architecture from TASK-003.

**Expected Output:** Documented error contract plus reusable error-handling and validation primitives wired into the backend skeleton.

**Dependencies:** TASK-003

**Deliverables:**
- Error handling design document (or section in backend docs) mapping scenarios to status codes per §6.3
- Standard error response envelope (e.g., `status`, `message`, optional `details`)
- Custom error classes (e.g., `ValidationError`, `NotFoundError`, `InvalidTransitionError`)
- Validation error formatter for field-level failures
- Global error middleware for unhandled exceptions (500)
- Async handler wrapper for Express route errors
- Example error payloads for: 400 validation, 400 invalid transition, 404 not found

**Completion Criteria:**
- [ ] All §3.2 error categories have defined status codes and response shapes
- [ ] Invalid transitions map to 400 with clear message (§5.3, §6.3)
- [ ] Not-found resources map to 404 (§2.3, §6.3)
- [ ] Error responses are machine-readable and suitable for frontend display
- [ ] Middleware integrated into Express app from TASK-003
- [ ] Strategy document is referenced by TASK-006 implementers

**Spec References:** §3.1, §3.2, §5.3, §6.3

**AI Workflow Note:** Ask AI to generate error taxonomy from spec §3.2 and §6.3; review for consistency before wiring routes in TASK-006.

---

## TASK-005: Ticket State Machine Enforcement

**Objective:** Implement isolated, testable domain logic that enforces ticket status transitions per spec §5.

**Task Description:** Build a dedicated state machine module in `src/domain/` that defines valid states, terminal states, allowed transitions, and a function to validate `(currentStatus, requestedStatus)` pairs. The module must reject self-transitions, transitions from terminal states, and any transition not listed in §5.2. This logic must be independent of HTTP layer concerns so it can be unit-tested and invoked exclusively from backend services (not the frontend).

**Expected Output:** A state machine module with unit tests covering all valid transitions and representative invalid transitions.

**Dependencies:** TASK-002 (status enum values aligned with models), TASK-004 (error types for invalid transitions)

**Deliverables:**
- State machine module encapsulating §5.1 states and §5.2 transition table
- `isValidTransition(from, to)` (or equivalent) returning boolean or structured result
- Enum or constant definitions shared with Ticket model
- Unit tests for all five valid transitions (must pass)
- Unit tests for terminal state outbound transitions (must fail)
- Unit tests for representative invalid paths listed in §5.3

**Completion Criteria:**
- [ ] All §5.2 transitions are accepted by the module
- [ ] All §5.3 invalid examples are rejected
- [ ] Terminal states (`Closed`, `Cancelled`) reject all outbound transitions
- [ ] Module has no dependency on Express or Mongoose (pure domain logic)
- [ ] Unit tests pass in CI/local test runner

**Spec References:** §4.2 (status business rules), §5.1–§5.3

**AI Workflow Note:** Prompt with §5.2 transition table only; require AI to enumerate invalid cases from §5.3 explicitly in tests.

---

## TASK-006: Backend API Implementation

**Objective:** Expose REST endpoints per spec §6 that implement all functional requirements with backend validation and persistence.

**Task Description:** Implement Express routes, controllers, and services for ticket CRUD operations, comment creation, keyword search, and status filtering. Wire validation (TASK-004), state machine (TASK-005), and Mongoose models (TASK-002) into update flows so invalid transitions never persist. Enforce §4 business rules: required fields, default priority/status, valid user references for `createdBy`, `assignedTo`, and comment authors. Return appropriate status codes per §6.3.

**Expected Output:** A running backend API that satisfies §2 functional requirements and §6 endpoint contract, verifiable via manual or automated HTTP calls.

**Dependencies:** TASK-002, TASK-003, TASK-004, TASK-005

**Deliverables:**
- `POST /tickets` — create with defaults (§2.1, §4.2)
- `GET /tickets` — list with `status` filter and `q` search (§2.2, §2.6, §2.7)
- `GET /tickets/:id` — detail with comments (§2.3)
- `PATCH /tickets/:id` — update fields and status via state machine (§2.4)
- `POST /tickets/:id/comments` — add comment (§2.5)
- Input validation for all required fields and enums (§3.1)
- Pagination or documented default limit on list endpoint (§2.2)
- Services orchestrating models, state machine, and error handling

**Completion Criteria:**
- [ ] All §6.1 and §6.2 endpoints are implemented and reachable
- [ ] Ticket creation returns 201 with persisted record and `Open` status
- [ ] Search matches title and description; filter accepts all five status values
- [ ] Invalid status transitions return 400; ticket status unchanged in DB (§5.3)
- [ ] Comments require non-empty message and valid ticket/user references (§4.3)
- [ ] Non-existent ticket returns 404 on GET, PATCH, and comment POST
- [ ] Manual smoke test documented or scripted

**Spec References:** §2.1–§2.7, §4, §5, §6, §3.1

**AI Workflow Note:** Implement one endpoint group per AI session (e.g., tickets CRUD, then comments) with spec section pasted into context; verify each against §6 before proceeding.

---

## TASK-007: Frontend Pages & Components

**Objective:** Deliver a React UI that consumes the backend API and supports the core ticket workflows defined in spec §2.

**Task Description:** Build frontend pages for ticket list, ticket detail, ticket creation, and ticket update (including status transition controls limited to valid next states for UX). Implement search-by-keyword and filter-by-status on the list view. Add comment submission on the detail view. Client-side validation may improve UX but must not replace backend enforcement (§3.1). Display API errors using the error contract from TASK-004.

**Expected Output:** A functional React application that exercises all §2 user flows against the running backend.

**Dependencies:** TASK-006

**Deliverables:**
- Ticket list page with status filter and keyword search (§2.2, §2.6, §2.7)
- Ticket detail page showing fields, comments, and update actions (§2.3, §2.4)
- Ticket creation form (title, description, priority, creator/assignee selection from seeded users) (§2.1)
- Comment form on detail page (§2.5)
- Status transition UI reflecting allowed next states (informational; backend remains authoritative)
- API client layer with typed or documented request/response shapes
- User-facing error messages mapped from API error responses (§3.2)

**Completion Criteria:**
- [ ] User can create, list, view, and update tickets end-to-end
- [ ] Search and status filter return expected results from backend
- [ ] Comments appear on detail view after submission
- [ ] Invalid transition attempts show backend error message without UI crash
- [ ] No authentication UI required (project non-goal)
- [ ] Frontend does not bypass backend validation for status changes

**Spec References:** §2.1–§2.7, §3.1, §6

**AI Workflow Note:** Provide API contract from TASK-006 and spec §2; generate components incrementally (list → detail → forms).

---

## TASK-008: Integration & Unit Testing

**Objective:** Establish comprehensive test coverage for business rules, state machine enforcement, and API behavior per spec §7.

**Task Description:** Configure the test harness (e.g., Jest/Vitest + supertest or equivalent) with a test MongoDB instance. Write unit tests for domain logic and integration tests for API endpoints. Mandatory coverage includes all valid and invalid state transitions (§7.1). Extend coverage to ticket CRUD, comments, search/filter, validation errors, and persistence across restarts (§7.2). Reference spec sections and acceptance criteria in test names for traceability (§7.3).

**Expected Output:** Passing test suite that fails if state machine enforcement or core API behavior regresses.

**Dependencies:** TASK-006 (API available), TASK-007 (frontend flows available for E2E if included)

**Deliverables:**
- Test harness connecting to test MongoDB (not mocked persistence for integration tests)
- **Unit tests:** state machine (TASK-005), validation utilities (TASK-004)
- **Integration tests — valid transitions:** Open→In Progress, In Progress→Resolved, Resolved→Closed, Open→Cancelled, In Progress→Cancelled (§7.1)
- **Integration tests — invalid transitions:** terminal state outbound, Open→Closed, Resolved→Open, unknown status values (§7.1, §5.3)
- Recommended coverage from §7.2: ticket CRUD, comments, search/filter, validation errors, persistence
- Documented command to run all tests from repository root
- Optional: frontend component tests or smoke E2E (as time permits)

**Completion Criteria:**
- [ ] All five §7.1 valid transition tests pass with GET verification after PATCH
- [ ] Invalid transition tests assert 4xx and unchanged persisted status
- [ ] At least one test per terminal state (`Closed`, `Cancelled`) proves no outbound transitions
- [ ] Tests run via documented single command
- [ ] Test names or descriptions reference spec sections and AC IDs (§7.3)

**Spec References:** §5, §7.1, §7.2, §7.3

**AI Workflow Note:** Paste §7.1 test matrix and acceptance-criteria test case IDs into prompt; generate integration tests against real test database.

---

## TASK-009: README & Setup Instructions

**Objective:** Enable a new developer (or evaluator) to clone, configure, seed, run, and test the system without tribal knowledge.

**Task Description:** Write a root README covering prerequisites (Node.js, MongoDB), environment setup, install steps, database seed commands, starting frontend and backend, running tests, and troubleshooting common failures. Include a concise architecture summary and links to spec documents. Document that authentication is optional and users are seed-only.

**Expected Output:** README sufficient for cold-start local development and demo of all §2 features.

**Dependencies:** TASK-001 through TASK-008 (accurate commands require working project)

**Deliverables:**
- Root `README.md` with setup, run, and test instructions
- Environment variable reference (MongoDB URI, ports, optional config)
- Seed script invocation documented
- Test execution command(s) including unit and integration tests
- Architecture overview: React frontend, Express backend, MongoDB persistence
- Links to `tool-specific/cursor-workflow/spec.md` and `project-context.md`

**Completion Criteria:**
- [ ] Fresh clone → documented steps → running app verified by second person or clean environment
- [ ] All tests runnable via documented command
- [ ] Prerequisites and ports are explicitly listed
- [ ] No secrets in README; references `.env.example` pattern
- [ ] Feature list maps to §2 functional requirements

**Spec References:** §3.3, §7.1, [project-context.md](./project-context.md)

**AI Workflow Note:** Generate README from actual package.json scripts; validate every command by execution before marking complete.

---

## TASK-010: Prompt History & AI Documentation

**Objective:** Demonstrate AI-assisted SDLC traceability from requirements through implementation, per project-context success criteria.

**Task Description:** Maintain a prompt and decision log capturing AI interactions across the project: requirements clarification, design choices, implementation prompts, test generation, and review feedback. Document key decisions (identifier type, schema approach, error shape, state machine module location, backend architecture) with rationale linked to spec sections. Ensure requirements → design → code → tests chain is auditable.

**Expected Output:** A durable documentation artifact in `tool-specific/cursor-workflow/` that an evaluator can follow to understand how AI was used at each SDLC stage.

**Dependencies:** TASK-001 through TASK-009 (log reflects completed work)

**Deliverables:**
- `ai-prompts/` documentation directory containing categorized AI interaction history:
  - planning.md
  - design.md
  - implementation.md
  - testing.md
  - debugging.md
  - code-review.md
  - documentation.md
   explaining the purpose, structure, and documentation rules with dated entries: prompt summary, spec refs, outcome, files touched
- Decision log entries for major forks (e.g., UUID vs integer, pagination approach, layer structure)
- Traceability matrix: spec section → task ID → deliverable (file/test name)
- Notes on AI limitations encountered and human corrections applied
- Reference to Cursor workflow docs: project-context, spec, tasks, cursor-rules

**Completion Criteria:**
- [ ] Every TASK-001–TASK-009 has at least one documented AI interaction or explicit "manual decision" entry in the appropriate `ai-prompts/*.md` file
- [ ] State machine and testing tasks show prompt → test coverage traceability
- [ ] Traceability matrix covers §2, §5, and §7.1 at minimum
- [ ] Document is concise, professional, and suitable for exercise evaluation
- [ ] Aligns with project-context "What Success Looks Like" (clean core, prompt history, traceability)

**Spec References:** [project-context.md](./project-context.md) (core goal, success criteria), §7.3

**AI Workflow Note:** This task meta-documents the workflow; append entries after each task completion rather than retrospectively only at the end.

---

## Traceability Matrix (Summary)

| Spec Section | Requirement | Task ID |
|--------------|-------------|---------|
| §2.1 | Ticket creation | TASK-006, TASK-007 |
| §2.2 | Ticket listing | TASK-006, TASK-007 |
| §2.3 | Ticket detail view | TASK-006, TASK-007 |
| §2.4 | Ticket update | TASK-005, TASK-006, TASK-007 |
| §2.5 | Commenting | TASK-006, TASK-007 |
| §2.6 | Search by keyword | TASK-006, TASK-007 |
| §2.7 | Filter by status | TASK-006, TASK-007 |
| §3.1 | Backend validation | TASK-004, TASK-006 |
| §3.2 | Error handling | TASK-004, TASK-006, TASK-007 |
| §3.3 | Persistence | TASK-001, TASK-002, TASK-008 |
| §4 | Data model | TASK-002, TASK-006 |
| §5 | State machine | TASK-005, TASK-006, TASK-008 |
| §6 | API contract | TASK-003, TASK-006, TASK-007 |
| §7.1 | Integration tests (mandatory) | TASK-008 |
| §7.2 | Additional test coverage | TASK-008 |
| §7.3 | Test traceability | TASK-008, TASK-010 |
| project-context | AI-assisted SDLC | TASK-010 |

---

## References

- [spec.md](./spec.md) — functional, non-functional, data model, API, and testing requirements
- [project-context.md](./project-context.md) — business context, constraints, tech stack, success criteria
- [acceptance-criteria.md](./acceptance-criteria.md) — verifiable behavior and test mappings
- [cursor-rules-or-instructions.md](./cursor-rules-or-instructions.md) — AI workflow rules
