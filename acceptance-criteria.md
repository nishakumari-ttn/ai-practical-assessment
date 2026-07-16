# Acceptance Criteria

**Project:** Support Ticket Management System — **Core tier**  
**Sources:** [project-context.md](./tool-specific/cursor-workflow/project-context.md), [spec.md](./tool-specific/cursor-workflow/spec.md), [tool-specific acceptance criteria](./tool-specific/cursor-workflow/acceptance-criteria.md), [tasks.md](./tool-specific/cursor-workflow/tasks.md), [requirements-analysis.md](./requirements-analysis.md)

This document defines **when Core delivery is complete**. Each item is a testable checkbox for evaluators. Detailed behavioral specs and TC-* test mappings live in [tool-specific/cursor-workflow/acceptance-criteria.md](./tool-specific/cursor-workflow/acceptance-criteria.md).

**How to verify**

| Tag | Meaning |
|-----|---------|
| **Auto** | Runnable command or automated test |
| **Manual** | Human observation (UI, repo review, cold start) |
| **Auto + Manual** | Automated backend proof; UI behavior confirmed manually |

Leave a box unchecked until verified in your environment. Documented test runs in [test-results.md](./test-results.md) are evidence only for the environment where they were executed.

---

## Core

*Mandatory functional scope for the selected project option (spec §2, §4, §5, §6).*

### Ticket workflows

- [ ] **AC-CORE-01 — Create ticket** — `POST /api/tickets` with non-empty title and description returns **201**; persisted ticket has `status: Open`, default `priority: Medium` when omitted, stable `id`, and timestamps. *(Spec §2.1, §4.2; Auto: `TC-CREATE-001`)*
- [ ] **AC-CORE-02 — List tickets** — `GET /api/tickets` returns **200** with summary fields (id, title, status, createdAt, updatedAt) and bounded results via pagination or documented default limit. *(Spec §2.2; Auto: `TC-LIST-001`)*
- [ ] **AC-CORE-03 — Ticket detail** — `GET /api/tickets/:id` returns **200** with full ticket fields and comments array; unknown id returns **404**. *(Spec §2.3; Auto: `TC-DETAIL-001`, `TC-DETAIL-002`)*
- [ ] **AC-CORE-04 — Update ticket fields** — `PATCH /api/tickets/:id` updates title, description, priority, and assignee; valid changes persist and `updatedAt` changes. *(Spec §2.4; Auto: `TC-UPDATE-001`)*
- [ ] **AC-CORE-05 — Add comment** — `POST /api/tickets/:id/comments` with non-empty message returns **201**; comment appears on subsequent detail GET. *(Spec §2.5; Auto: `TC-COMMENT-001`)*
- [ ] **AC-CORE-06 — Keyword search** — `GET /api/tickets?q=` matches title and description server-side (case-insensitive); empty result returns **200** with empty array. *(Spec §2.6; Auto: `TC-SEARCH-001`–`TC-SEARCH-003`)*
- [ ] **AC-CORE-07 — Status filter** — `GET /api/tickets?status=` filters server-side by valid status values; combinable with `q`. *(Spec §2.7; Auto: `TC-FILTER-001`, `TC-FILTER-002`)*
- [ ] **AC-CORE-08 — Full-stack UI flows** — React UI supports list, create, detail, field update, status change, search, filter, and comment submission against the running API. *(Spec §2; TASK-007; Manual: [ui-flow.md](./ui-flow.md))*

### Data model and persistence

- [ ] **AC-CORE-09 — MongoDB persistence** — Tickets and comments are stored in MongoDB (not in-memory); data readable after application stop/start. *(Spec §3.3; Auto: `TC-PERSIST-001`–`TC-PERSIST-003`)*
- [ ] **AC-CORE-10 — Seeded users** — `npm run seed -w backend` creates idempotent seed users (Admin, Support Engineer, Agent) with unique emails; no user create/update/delete API or UI. *(Spec §4.1; Auto + Manual: seed script + confirm no user-management screens)*
- [ ] **AC-CORE-11 — User references on writes** — Ticket create/update and comment create accept only valid seeded user ids for `createdBy`, `assignedTo`, and comment author. *(Spec §4.1, §4.3; Auto: `TC-CREATE-003`, `TC-USER-001`)*

### Status state machine (backend-enforced)

- [ ] **AC-CORE-12 — Valid transitions succeed** — All five spec transitions persist correctly: Open→In Progress, In Progress→Resolved, Resolved→Closed, Open→Cancelled, In Progress→Cancelled. *(Spec §5.2, §7.1; Auto: `TC-TRANS-VALID-001`–`TC-TRANS-VALID-005`)*
- [ ] **AC-CORE-13 — Invalid transitions rejected** — Disallowed transitions (e.g., Open→Closed, Resolved→Open, terminal outbound) return **400**; persisted status unchanged. *(Spec §5.3, §7.1; Auto: `TC-TRANS-INVALID-001`–`TC-TRANS-INVALID-005`)*
- [ ] **AC-CORE-14 — Terminal states immutable** — No outbound transition from **Closed** or **Cancelled** is accepted. *(Spec §5.1, §7.1; Auto: `TC-TRANS-INVALID-003`, `TC-TRANS-INVALID-004`)*
- [ ] **AC-CORE-15 — Atomic failure on bad transition** — A PATCH combining valid field changes with an invalid status does not partially persist field updates. *(Spec §5.3; Auto: integration invalid-transition suite)*

### Scope boundaries (Core non-goals)

- [ ] **AC-CORE-16 — No authentication UI** — Application usable without login; creator/assignee/comment author selected from seeded users. *(Project-context non-goals; Manual)*
- [ ] **AC-CORE-17 — No production deployment** — Local development setup documented; production deploy not required for Core completion. *(Project-context; Manual: README scope)*

---

## Validation

*Backend is the authority for correctness (spec §3.1, AC-011).*

- [ ] **AC-VAL-01 — Required fields on create** — Missing or whitespace-only title or description returns **400**; no ticket created. *(Spec §2.1, §4.2; Auto: `TC-CREATE-002`)*
- [ ] **AC-VAL-02 — Required fields on update** — PATCH with empty title or description returns **400**; stored values unchanged. *(Spec §2.4; Auto: `TC-UPDATE-002`)*
- [ ] **AC-VAL-03 — Comment message required** — Empty or whitespace-only comment message returns **400**; no comment created. *(Spec §2.5, §4.3; Auto: `TC-COMMENT-002`)*
- [ ] **AC-VAL-04 — Valid priority enum** — Invalid `priority` on create or update returns **400**. *(Spec §4.2; Auto: validator/integration tests)*
- [ ] **AC-VAL-05 — Valid status enum** — Unknown status in PATCH or invalid `status` query param returns **400**. *(Spec §2.7, §5; Auto: `TC-FILTER-003`, `TC-TRANS-INVALID-005`)*
- [ ] **AC-VAL-06 — Valid user references** — Unknown `createdBy`, `assignedTo`, or comment author id returns **400**. *(Spec §4.1; Auto: `TC-CREATE-003`)*
- [ ] **AC-VAL-07 — Ticket existence** — Comment or PATCH on non-existent ticket returns **404**. *(Spec §2.3, §2.5; Auto: `TC-COMMENT-003`, `TC-DETAIL-002`)*
- [ ] **AC-VAL-08 — Client cannot override create status** — New tickets are always created as **Open** regardless of client payload. *(AC-001; Auto: create integration tests)*
- [ ] **AC-VAL-09 — Backend-only enforcement** — Invalid API requests fail even when bypassing the UI (e.g., direct HTTP/curl). *(Spec §3.1; Auto: integration tests)*

---

## Error Handling

*Consistent, actionable API and UI errors (spec §3.2, §6.3).*

- [ ] **AC-ERR-01 — Error envelope shape** — API error responses use `{ error: { code, message, details? } }` across endpoints. *(Spec §3.2; Auto: `TC-VALIDATION-003`, `npm run verify:errors -w backend`)*
- [ ] **AC-ERR-02 — HTTP status mapping** — Validation and invalid transitions → **400**; not found → **404**; unexpected server errors → **500**. *(Spec §6.3; Auto: integration + verify script)*
- [ ] **AC-ERR-03 — Invalid transition message** — Invalid status change returns clear error (e.g., code `INVALID_TRANSITION`) without mutating stored status. *(Spec §5.3; Auto: `TC-TRANS-INVALID-*`)*
- [ ] **AC-ERR-04 — No partial persistence on failure** — Failed validation or transition leaves existing ticket/comment data unchanged in MongoDB. *(Spec §5.3; Auto: pre/post GET in invalid-transition tests)*
- [ ] **AC-ERR-05 — Frontend displays API errors** — UI shows backend `error.message` for failed create, update, transition, and comment actions; page remains usable after error. *(Spec §3.2; Manual: submit invalid forms and forced bad transitions in browser)*
- [ ] **AC-ERR-06 — Frontend does not fake success** — After a failed status transition, displayed status matches backend state on refresh. *(Spec §3.1; Manual: attempt disallowed transition in UI)*

---

## Testing

*Mandatory integration coverage for the state machine (spec §7.1, project-context mandatory constraints).*

- [ ] **AC-TEST-01 — Single test command** — `npm test` from repository root runs unit and integration suites. *(Spec §7, TASK-008; Auto)*
- [ ] **AC-TEST-02 — Real MongoDB for integration** — Integration tests use a test MongoDB instance (`TEST_MONGODB_URI`), not mocked persistence. *(Spec §7.1; Auto: inspect `backend/src/test/setup/`)*
- [ ] **AC-TEST-03 — All valid transitions covered** — Five integration tests (or equivalent cases) assert **200**, persisted status, and GET verification for each §5.2 transition. *(Spec §7.1; Auto: `transitions.valid.test.ts`)*
- [ ] **AC-TEST-04 — Invalid transitions covered** — Integration tests assert **400** and unchanged DB status for representative invalid paths. *(Spec §7.1; Auto: `transitions.invalid.test.ts`)*
- [ ] **AC-TEST-05 — Terminal state outbound tests** — At least one test each proving **Closed** and **Cancelled** reject further transitions. *(Spec §7.1; Auto: `TC-TRANS-INVALID-003`, `TC-TRANS-INVALID-004`)*
- [ ] **AC-TEST-06 — State machine unit tests** — Domain module unit tests cover valid, invalid, self-transition, and terminal cases independently of HTTP. *(Spec §5, TASK-005; Auto: `stateMachine.test.ts`)*
- [ ] **AC-TEST-07 — CRUD, comments, search, filter** — Integration tests cover ticket lifecycle, comments, `q` search, and `status` filter. *(Spec §7.2; Auto: `tickets.integration.test.ts`)*
- [ ] **AC-TEST-08 — Persistence test** — Integration test confirms data survives disconnect/reconnect. *(Spec §3.3, §7.2; Auto: `persistence.test.ts`)*
- [ ] **AC-TEST-09 — Traceability** — Test names or descriptions reference spec sections and/or TC-* / AC-* ids. *(Spec §7.3; Manual: review test file names and descriptions)*

**Documented evidence (July 2026 session):** [test-results.md](./test-results.md) records **76/76** passing (`43` unit + `33` integration) when MongoDB was available. Re-run `npm test` to verify in your environment.

---

## Documentation

*Evaluator can run, test, and trace requirements without tribal knowledge (TASK-009, TASK-010).*

- [ ] **AC-DOC-01 — README cold start** — [README.md](./README.md) documents prerequisites, install, env setup, seed, dev start, test commands, and default ports. *(TASK-009; Manual: follow README on clean clone)*
- [ ] **AC-DOC-02 — Environment templates only** — `.env.example` files exist; no secrets committed to the repository (`.env` gitignored). *(TASK-001; Manual: confirm `.gitignore` and no tracked `.env` files)*
- [ ] **AC-DOC-03 — Requirements traceability** — [requirements-analysis.md](./requirements-analysis.md) and workflow docs (`spec.md`, `tasks.md`, tool-specific `acceptance-criteria.md`) align with implementation scope. *(Manual: spot-check mapping)*
- [ ] **AC-DOC-04 — API contract documented** — Endpoints, query params, and error conventions documented (README and/or [api-contract.md](./api-contract.md)). *(Spec §6; Manual)*
- [ ] **AC-DOC-05 — AI collaboration history** — `ai-prompts/` contains categorized prompt history with traceability to tasks and spec sections. *(TASK-010; Manual: review `ai-prompts/documentation.md`)*
- [ ] **AC-DOC-06 — Architecture notes** — Backend layering, state machine location, and schema decisions documented under `docs/`. *(TASK-003, TASK-002; Manual: `docs/architecture.md`, `docs/schema-decisions.md`)*

---

## Stretch (optional — not required for Core completion)

*Do not check these for Core sign-off unless explicitly in scope for your assessment tier.*

- [ ] **AC-STRETCH-01 — Authentication and authorization** — Login, session/JWT, and role-based access control.
- [ ] **AC-STRETCH-02 — Production deployment** — Containerized or cloud deployment with CI/CD pipeline.
- [ ] **AC-STRETCH-03 — User management** — Create, update, delete users via API or admin UI.
- [ ] **AC-STRETCH-04 — Ticket deletion** — Delete or soft-delete tickets with defined comment cascade semantics (spec §4.4 open item).
- [ ] **AC-STRETCH-05 — Frontend automated tests** — Component or E2E tests (Vitest, Playwright, etc.) for UI regressions.
- [ ] **AC-STRETCH-06 — OpenAPI / Swagger** — Machine-readable API specification published alongside implementation.

---

## Spec mapping index

| Acceptance section | Spec sections | Workflow AC ids |
|--------------------|---------------|-----------------|
| Core — workflows | §2.1–§2.7, §6 | AC-001–AC-009 |
| Core — persistence & users | §3.3, §4.1 | AC-010, AC-012 |
| Core — state machine | §5.1–§5.3 | AC-005, AC-006 |
| Validation | §3.1, §4 | AC-011 |
| Error handling | §3.2, §5.3, §6.3 | AC-006, AC-011 |
| Testing | §7.1–§7.3 | AC-005, AC-006, AC-010 |
| Documentation | project-context, TASK-009–010 | — |

---

## Edge cases and failure scenarios

Detailed planning analysis (expected behavior, recovery paths, test coverage, and gaps) lives in [requirements-analysis.md § Edge Cases and Failure Scenarios](./requirements-analysis.md). Use alongside the checkboxes above when evaluating robustness beyond Core happy paths.

---

| Topic | Notes |
|-------|-------|
| `GET /api/users` | Implemented for UI dropdowns; not listed in spec §6 API table. Core checklist treats seeded users via seed script + write validation; users list endpoint is supporting behavior. |
| Comment sort order | Spec allows oldest-first or newest-first; verify actual UI order manually. |
| Self-transitions | Default expectation: reject; confirm via `stateMachine.test.ts` / integration tests. |
| Frontend test automation | Not mandatory for Core; UI criteria in AC-CORE-08 and AC-ERR-05/06 require manual verification. |
| `.env` in working tree | Local `backend/.env` may exist for development; completion requires it is **not committed** (gitignored). |
