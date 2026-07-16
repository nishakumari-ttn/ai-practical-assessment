# Implementation Plan

**Project:** Support Ticket Management System — Core tier  
**Primary task plan:** [tool-specific/cursor-workflow/tasks.md](./tool-specific/cursor-workflow/tasks.md)  
**Requirements:** [requirements-analysis.md](./requirements-analysis.md) | **Completion checklist:** [acceptance-criteria.md](./acceptance-criteria.md)

---

## Overview

This plan describes how the Support Ticket Management System was built as a **spec-driven, full-stack monorepo** with human approval gates between TASK-001–010. Work followed [tasks.md](./tool-specific/cursor-workflow/tasks.md) in dependency order: establish the repository and database layer, build a layered Express API with backend-authoritative validation and a pure domain state machine, expose REST endpoints, deliver a React UI that consumes the API, then add integration/unit tests and documentation.

### Architecture summary

```
Browser (React 19 + Vite, :5173)
        │  HTTP / fetch → /api
        ▼
Express 5 API (:3001)
  routes → controllers → services → repositories → Mongoose models
        │                      └── domain/stateMachine.ts (pure)
        ▼
MongoDB (:27017)
  development DB: support-tickets
  test DB:        support-tickets-test
```

### Technology stack (as implemented)

| Layer | Technology | Location / notes |
|-------|------------|------------------|
| Frontend | React 19, Vite 6, TypeScript, React Router | `frontend/` |
| Backend | Node.js 20+, Express 5, TypeScript, tsx | `backend/` |
| Persistence | MongoDB, Mongoose 8 | `backend/src/models/`, `backend/src/config/database.ts` |
| Validation | Custom TypeScript validators + Mongoose schema enums | `backend/src/validators/` |
| Domain logic | Pure state machine module | `backend/src/domain/stateMachine.ts` |
| Error handling | `AppError` hierarchy + global middleware | `backend/src/errors/`, `backend/src/middleware/` |
| Testing | Node.js built-in test runner (`node:test`) | `backend/src/domain/`, `backend/src/validators/`, `backend/src/test/` |
| Monorepo | npm workspaces, concurrently, ESLint, Prettier | Root `package.json`; shared ESLint config in `shared/eslint/` |
| Seeded users | Idempotent seed script (users only) | `backend/src/scripts/seed.ts` |

### Scope boundaries

**In scope (Core):** Ticket CRUD, comments, keyword search, status filtering, backend-enforced lifecycle, MongoDB persistence, seed-only users, backend integration tests for valid/invalid transitions.

**Out of scope:** Authentication UI, production deployment, user-management CRUD, ticket/comment delete APIs, frontend automated/E2E tests, Stretch-tier features.

---

## Task Breakdown

Mapped to [tasks.md](./tool-specific/cursor-workflow/tasks.md). Each task had explicit completion criteria before the next began.

| Task | Objective | Key deliverables | Spec refs |
|------|-----------|------------------|-----------|
| **TASK-001** | Repository setup | npm workspaces monorepo (`backend/`, `frontend/`); TypeScript, ESLint, Prettier; `.env.example`; `docs/architecture.md` | §3.3, project-context |
| **TASK-002** | MongoDB, models, seed | Mongoose models (User, Ticket, Comment); `connectDatabase`; idempotent seed (3 roles); `docs/schema-decisions.md` | §4, §3.3 |
| **TASK-003** | Backend architecture | Layered structure: routes → controllers → services → repositories → models; `/api` prefix; `docs/backend-architecture.md` | §3, §6 |
| **TASK-004** | Error handling & validation | `AppError` types, error middleware, validator utilities, `docs/error-handling.md` | §3.1, §3.2, §6.3 |
| **TASK-005** | State machine | Pure `stateMachine.ts`; `assertValidTransition`; 32 domain unit tests | §5 |
| **TASK-006** | REST API | `POST/GET /tickets`, `GET/PATCH /tickets/:id`, `POST /tickets/:id/comments`, `GET /users`; search (`q`), filter (`status`), pagination; smoke/verify scripts | §2, §4–§6 |
| **TASK-007** | React frontend | List, create, detail pages; API client; search/filter UI; status transition controls; comment form; error display | §2, §3.1, §6 |
| **TASK-008** | Integration & unit tests | Test harness under `backend/src/test/`; integration suites for transitions, CRUD, persistence; root `npm test` | §5, §7 |
| **TASK-009** | README & setup | Root `README.md` with install, seed, run, test, API overview | §3.3, project-context |
| **TASK-010** | AI documentation | Categorized `ai-prompts/` history; traceability matrix in `ai-prompts/documentation.md` | project-context, §7.3 |

### Task dependencies

```mermaid
flowchart TD
  T1[TASK-001 Repo setup] --> T2[TASK-002 MongoDB models seed]
  T2 --> T3[TASK-003 Backend architecture]
  T3 --> T4[TASK-004 Error handling]
  T3 --> T5[TASK-005 State machine]
  T2 --> T5
  T4 --> T6[TASK-006 REST API]
  T5 --> T6
  T6 --> T7[TASK-007 Frontend]
  T6 --> T8[TASK-008 Tests]
  T7 --> T8
  T6 --> T9[TASK-009 README]
  T7 --> T9
  T8 --> T9
  T9 --> T10[TASK-010 AI prompts]
```

### Implementation details by concern

**MongoDB / Mongoose (TASK-002)**  
- ObjectId identifiers serialized as string `id` in JSON responses.  
- Defaults: `priority` → Medium, `status` → Open, `assignedTo` → null.  
- Indexes: unique user email, ticket status, text index on title/description for search.  
- Referential integrity enforced in service layer, not MongoDB foreign keys.  
- No delete endpoints (restrict semantics per `docs/schema-decisions.md`).

**Backend validation (TASK-004, TASK-006)**  
- Custom validators in `backend/src/validators/` (required strings, enums, ObjectId format).  
- Mongoose schema enums for persistence-layer constraints.  
- Services validate user existence, ticket existence, and invoke state machine before status writes.

**Error handling (TASK-004)**  
- Consistent envelope: `{ error: { code, message, details? } }`.  
- **400** validation and invalid transitions (`INVALID_TRANSITION`); **404** not found; **500** unexpected errors.  
- Failed transitions do not partially persist field updates.

**State machine (TASK-005)**  
- Isolated pure module with no Express/Mongoose imports.  
- Five valid transitions per spec §5.2; terminal states Closed and Cancelled reject all outbound transitions.  
- Invoked from `ticket.service.ts` before persisting status changes.

**Frontend (TASK-007)**  
- Routes: `/tickets`, `/tickets/new`, `/tickets/:id`.  
- Typed API client in `frontend/src/api/`; transition hints in `frontend/src/constants/statusTransitions.ts`.  
- Backend remains authoritative; UI displays API error messages on failure.  
- Seeded users loaded via `GET /api/users` for dropdowns (supporting endpoint; not listed in spec §6 API table).

**Integration testing (TASK-008)**  
- Real MongoDB test database via `TEST_MONGODB_URI` (default `support-tickets-test`).  
- Harness: `backend/src/test/setup/` (register, testDb, httpClient, fixtures, testContext).  
- Suites: `transitions.valid.test.ts`, `transitions.invalid.test.ts`, `tickets.integration.test.ts`, `persistence.test.ts`.  
- Integration runs with `--test-concurrency=1` to avoid shared-DB races.  
- Documented run: `npm test` (43 unit + 33 integration = 76 total per [test-results.md](./test-results.md), verified July 2026 with MongoDB available).

---

## Milestones

| Milestone | Tasks | Completion signal | Acceptance mapping |
|-----------|-------|-------------------|-------------------|
| **M1 — Foundation** | TASK-001, TASK-002 | `npm install` succeeds; MongoDB connects; seed creates 3 users; models match spec §4 | AC-CORE-10, AC-CORE-11 |
| **M2 — Backend platform** | TASK-003, TASK-004 | Layered Express app starts; error envelope documented and wired | AC-ERR-01, AC-ERR-02 |
| **M3 — Domain rules** | TASK-005 | State machine unit tests pass (32 cases); no HTTP/Mongoose coupling | AC-CORE-12–14 (unit layer) |
| **M4 — API complete** | TASK-006 | All §6 endpoints reachable; smoke/verify scripts pass with MongoDB + seed | AC-CORE-01–07, AC-VAL-* |
| **M5 — UI complete** | TASK-007 | End-to-end flows via browser against running API | AC-CORE-08, AC-ERR-05–06 (manual) |
| **M6 — Quality gate** | TASK-008 | `npm test` passes; valid/invalid transition integration tests green | AC-TEST-*, AC-CORE-12–15 |
| **M7 — Evaluator-ready** | TASK-009, TASK-010 | README cold-start docs; `ai-prompts/` traceability | AC-DOC-* |
| **M8 — Assessment artifacts** | Root lifecycle docs | `requirements-analysis.md`, `acceptance-criteria.md`, `implementation-plan.md`, etc. | Assessment review |

---

## AI Usage Plan

**Tool:** Cursor (Agent mode)  
**Workflow rules:** [tool-specific/cursor-workflow/cursor-rules-or-instructions.mdc](./tool-specific/cursor-workflow/cursor-rules-or-instructions.mdc)  
**Prompt history:** [ai-prompts/](./ai-prompts/) (PROMPT-001 through PROMPT-032b indexed in [ai-prompts/documentation.md](./ai-prompts/documentation.md))

### How Cursor was used across the SDLC

| Phase | Cursor role | Human role | Evidence |
|-------|-------------|------------|----------|
| **Planning** | Generated workflow docs (`project-context.md`, `spec.md`, `tasks.md`, `acceptance-criteria.md`) from structured prompts | Approved scope; resolved ambiguities before coding | [ai-prompts/planning.md](./ai-prompts/planning.md) PROMPT-001–007, 009 |
| **Design** | Proposed architecture layers, API surface, schema decisions, frontend routes, test harness design | Design approval before each implementation task | [ai-prompts/design.md](./ai-prompts/design.md) PROMPT-012, 015, 017, 019, 022, 024, 032a |
| **Implementation** | Scaffolded monorepo, models, API, frontend components per task boundaries | One-task-at-a-time approval; rejected scope creep | [ai-prompts/implementation.md](./ai-prompts/implementation.md) PROMPT-008, 013, 016, 018, 020, 023, 025 |
| **Testing** | Generated state machine unit tests and integration harness; deferred then completed TASK-008 | Approved test plan; fixed concurrency isolation after failures | [ai-prompts/testing.md](./ai-prompts/testing.md) PROMPT-021*, 032a/b |
| **Debugging** | Diagnose-only prompts for MongoDB visibility and CORS PATCH preflight | Provided exact browser errors; chose CORS fix (Option A) | [ai-prompts/debugging.md](./ai-prompts/debugging.md) PROMPT-014, 027–029 |
| **Code review** | TASK-001 compliance re-review when `tasks.md` changed | Accepted/rejected findings explicitly | [ai-prompts/code-review.md](./ai-prompts/code-review.md) PROMPT-010–011 |
| **Documentation** | README (TASK-009), prompt history (TASK-010), root lifecycle synthesis | Verified commands and transcript references | [ai-prompts/documentation.md](./ai-prompts/documentation.md) PROMPT-026, 030–031 |

### AI workflow practices

1. **Spec-first prompts** — Each session cited spec sections and task IDs before code generation.  
2. **Human gates** — No TASK-N+1 until TASK-N completion criteria met.  
3. **Diagnose before fix** — Debugging prompts requested analysis only until root cause confirmed (CORS, test flakiness).  
4. **Traceability** — PROMPT-IDs, transcript references, and accept/modify/reject decisions logged in `ai-prompts/`.  
5. **Incremental delivery** — API built endpoint groups separately; frontend built list → detail → forms.

### AI limitations managed

- Prompt summaries labeled when exact transcript text unavailable.  
- Test results tied to documented runs in [test-results.md](./test-results.md), not assumed for all environments.  
- Lifecycle docs synthesized from existing evidence; assessment-pass prompts documented separately in [final-ai-usage-summary.md](./final-ai-usage-summary.md).

---

## Risks

| Risk | Description | Likelihood | Impact |
|------|-------------|------------|--------|
| **Client-only status enforcement** | Frontend could update UI state without backend persistence | Medium | High — violates core requirement |
| **Invalid transition partial writes** | PATCH could save field changes when status transition fails | Medium | High — data integrity |
| **Unbounded list responses** | `GET /tickets` without limits could overload API | Medium | Medium |
| **Orphan comments** | Ticket deletion without cascade policy | Low (no delete API) | Medium |
| **Test flakiness** | Parallel integration tests sharing one test DB | High (observed) | Medium |
| **CORS blocking PATCH** | Default `cors()` may omit PATCH in preflight | Medium (observed) | High — status updates fail in browser |
| **AI scope creep** | Agent adds unrequested features or dependencies | Medium | Medium |
| **Documentation drift** | README written before TASK-008 may contradict test commands | Medium (observed) | Low — evaluator confusion |
| **Spec ambiguity** | Open items (deletion semantics, `GET /users`, comment sort order) | Medium | Low — acceptable for Core if documented |
| **No frontend automated tests** | UI regressions undetected by `npm test` | Medium | Medium |
| **Secrets in repository** | Local `.env` accidentally committed | Low | High |

---

## Mitigation

| Risk | Mitigation implemented |
|------|------------------------|
| Client-only enforcement | Pure `stateMachine.ts` invoked only from `ticket.service.ts`; integration tests bypass UI |
| Partial writes on failed transition | Service-layer atomic failure; invalid-transition tests assert pre/post GET unchanged |
| Unbounded lists | Pagination with default limit 50, max 100 (`query.validator.ts`) |
| Orphan comments | No ticket delete endpoints; restrict semantics documented |
| Test flakiness | `--test-concurrency=1`; isolated `TEST_MONGODB_URI`; collection cleanup between suites |
| CORS PATCH | Explicit CORS config allowing PATCH method in `backend/src/app.ts` |
| AI scope creep | Cursor rules + one-task-at-a-time approval; spec-driven prompts |
| Documentation drift | Root lifecycle docs (`test-results.md`, `test-strategy.md`); README refresh noted in [reflection.md](./reflection.md) |
| Spec ambiguity | Documented in [requirements-analysis.md](./requirements-analysis.md) clarifications; schema decisions in `docs/` |
| No frontend tests | Manual UI verification via [ui-flow.md](./ui-flow.md); backend integration tests cover API contract |
| Secrets | `.env` in `.gitignore`; `.env.example` templates only; AC-DOC-02 manual repo check |

### Verification commands

```bash
npm install
npm run seed -w backend          # requires MongoDB
npm run dev                      # backend :3001, frontend :5173
npm test                         # 76 tests (requires MongoDB)
npm run smoke:api -w backend     # API smoke checks (requires MongoDB + seed)
npm run verify:errors -w backend # error envelope spot checks
```
