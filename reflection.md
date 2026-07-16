# Reflection

**Project:** Support Ticket Management System — Core tier  
**Tool:** Cursor (Agent mode)  
**Evidence:** [ai-prompts/](./ai-prompts/) (PROMPT-001–032b), [test-results.md](./test-results.md), [tool-workflow.md](./tool-workflow.md)

---

## What I Built

A full-stack support ticketing application aligned with [spec.md](./tool-specific/cursor-workflow/spec.md) Core requirements:

- **Frontend:** React 19 + Vite SPA with ticket list, create, detail, search, status filter, field updates, status transitions, and comments
- **Backend:** Express 5 REST API under `/api` with layered architecture (routes → controllers → services → repositories → models)
- **Database:** MongoDB via Mongoose — User, Ticket, Comment entities; seed-only users; persistence across restarts
- **Domain:** Pure `stateMachine.ts` module enforcing the five valid transitions; terminal states immutable
- **Quality:** 76 automated backend tests (43 unit + 33 integration against real MongoDB); supplementary smoke and error-verification scripts

Work followed TASK-001–010 in [tasks.md](./tool-specific/cursor-workflow/tasks.md) with explicit approval between tasks. Out of scope by design: authentication, production deployment, user-management CRUD, frontend E2E automation.

---

## How I Used AI (across the lifecycle)

Cursor was used as a **pair-programmer under human control**, not as an autonomous developer. The workflow ([tool-workflow.md](./tool-workflow.md)) treated `project-context.md`, `spec.md`, `tasks.md`, and `acceptance-criteria.md` as source of truth before any implementation prompt.

| Phase | How AI was used | Human role |
|-------|-----------------|------------|
| **Requirements** | Generated workflow docs (project-context, spec, tasks, acceptance criteria) from structured prompts | Approved scope; no application code in planning phase |
| **Planning & design** | Proposed per-task plans (schema, layers, API, UI, test harness) — PROMPT-012–024, 032a | Approved each plan before implementation; rejected scope beyond current task |
| **Implementation** | Scaffolded monorepo, models, API, React UI per approved task — PROMPT-008–025 | One-task-at-a-time gates; verified deliverables against completion criteria |
| **Testing** | Unit tests, integration harness, smoke/verify scripts — PROMPT-021*, 032b | Approved TASK-008 plan; diagnosed 14 integration failures; re-ran suite |
| **Debugging** | Diagnosis-only turns (MongoDB Compass, CORS) — PROMPT-014, 027–028; fix on approval — PROMPT-029 | Ran seed command; supplied exact browser error; chose CORS Option A |
| **Code review** | TASK-001 compliance re-review when `tasks.md` changed — PROMPT-010/011 | Review-only first; approved doc-only fixes; blocked TASK-002 in same turn |
| **Documentation** | README, `ai-prompts/` history, traceability matrix — PROMPT-026, 030–031; root lifecycle docs in assessment pass | Verified commands and transcript references; completed candidate-facing summaries |

Indexed interactions: **PROMPT-001 through PROMPT-032b** in [ai-prompts/documentation.md](./ai-prompts/documentation.md). Assessment-pass lifecycle prompts may not yet be indexed as PROMPT-033+.

---

## What AI Helped With Most

1. **Scaffolding speed** — Monorepo structure, TypeScript/ESLint/Prettier configs, and layered backend layout (TASK-001–003) were generated quickly from spec references.
2. **State machine + tests** — Pure domain module and 32 parameterized unit tests matched spec §5 with minimal back-and-forth (TASK-005).
3. **Integration test harness** — TASK-008 suite covering valid/invalid transitions, CRUD, search/filter, and persistence against a real test database.
4. **Workflow documentation** — Spec, tasks, acceptance criteria, and categorized prompt history gave evaluators an auditable trail.
5. **Targeted debugging** — Once given the exact PATCH preflight error (PROMPT-028), AI identified the CORS root cause and proposed a minimal server-side fix.

AI was most valuable when prompts were **narrow, spec-cited, and gated** — not when asked to “build everything” in one pass.

---

## What AI Got Wrong

1. **Generic CORS diagnosis (PROMPT-027)** — Initial analysis listed environmental causes (backend down, wrong URL) without identifying the PATCH preflight gap. Required the **exact browser console message** before root cause was clear.
2. **Documentation inaccuracy in some artifacts** — Early lifecycle summaries referenced Zod validators and HTTP 409 for invalid transitions; the implementation uses custom validators and **400** / `INVALID_TRANSITION`. Corrected in [design-notes.md](./design-notes.md) during the assessment pass.
3. **Documentation drift** — Route files and `docs/backend-architecture.md` still contain “stub until TASK-006” language although endpoints are fully implemented. AI did not proactively reconcile docs after TASK-006/008.
4. **Integration test isolation** — First full integration run had **14 failures** from parallel test files sharing one MongoDB database. Fixed with `--test-concurrency=1`, but the initial harness design did not anticipate the race.
5. **Timing of README vs TASK-008** — README (TASK-009) was drafted before integration tests finished, creating temporary inconsistency. README now documents 76 tests; some older references in workflow docs may still lag.

AI did **not** run MongoDB, execute tests, or use the browser UI autonomously — those validations required human action.

---

## How I Validated AI Output

| Validation type | What was checked |
|-----------------|------------------|
| **Automated tests** | `npm test` — 76/76 passed (July 2026 session, MongoDB required) per [test-results.md](./test-results.md) |
| **Scripts** | `npm run smoke:api -w backend` (14/14); `npm run verify:errors -w backend` |
| **Task completion criteria** | Checklist re-run after PROMPT-011 (TASK-001) and per-task gates |
| **Spec traceability** | Matrix in [ai-prompts/documentation.md](./ai-prompts/documentation.md) maps §2–§7 to code and tests |
| **Runtime debugging** | Seed created Compass-visible DB; CORS fix verified via PATCH from browser; integration re-run after concurrency fix |
| **Prompt audit** | PROMPT-IDs linked to transcript; accept/modify/reject logged in `ai-prompts/` |
| **Manual UI** | Ticket flows exercised per [ui-flow.md](./ui-flow.md) — no frontend automated tests |

I treated AI-generated code as **untrusted until tested** — especially state transitions, validation, and persistence paths mandated by project-context.

---

## What I Would Improve Next

1. **Documentation hygiene** — Update stale stub comments and `docs/backend-architecture.md` immediately when tasks complete; single source of truth for API error codes and field names.
2. **Test harness design upfront** — Plan MongoDB isolation (`--test-concurrency=1`, separate `TEST_MONGODB_URI`) before writing parallel integration files.
3. **Frontend smoke tests** — Lightweight Vitest + API mocks for critical UI paths; backend tests alone do not catch CORS or rendering regressions.
4. **Git from day one** — Natural commit/PR history instead of synthetic `pr-description.md`; easier diff-based review.
5. **Explicit `GET /api/users` in spec** — Supporting endpoint added for dropdowns but absent from original §6 table; clarify in requirements earlier.
6. **README/task sync** — Finalize test commands in README in the same session as TASK-008 completion.

---

## Reusable Workflow (prompts, rules, specs, templates)

### Document stack (priority order)

1. `tool-specific/cursor-workflow/project-context.md` — constraints and success criteria  
2. `tool-specific/cursor-workflow/spec.md` — requirements source of truth  
3. `tool-specific/cursor-workflow/tasks.md` — sequential TASK-001–010 plan  
4. `tool-specific/cursor-workflow/acceptance-criteria.md` — AC/TC mappings  
5. `tool-specific/cursor-workflow/cursor-rules-or-instructions.mdc` — Cursor behavior rules  

### Interaction pattern

```
Read spec + task → design/plan prompt → human approval
  → implement one task → verify criteria → record in ai-prompts/
  → (debug: diagnose-only → exact error → minimal fix)
```

### Prompt categories (`ai-prompts/`)

| File | Use for |
|------|---------|
| `planning.md` | Workflow doc generation, pre-implementation analysis |
| `design.md` | Architecture/schema/API/UI plans before coding |
| `implementation.md` | Task-scoped code generation |
| `testing.md` | Test plans, harness, suite implementation |
| `debugging.md` | Runtime diagnosis and fixes |
| `code-review.md` | Compliance reviews against current tasks.md |
| `documentation.md` | README, prompt index, traceability matrix |

### Rules that worked

- **“Do not start TASK-N+1”** in every implementation prompt  
- **Diagnose before fix** — no code changes until root cause confirmed (MongoDB, CORS)  
- **Smallest correct change** — PROMPT-011 limited to doc fixes; PROMPT-029 limited to CORS config  
- **Label uncertainty** — “Prompt Summary” when exact transcript text unavailable  
- **Backend authority** — repeated in spec, rules, and implementation; frontend transition map marked UX-only  

### Templates worth reusing

- Task completion criteria tables in `tasks.md`  
- Acceptance criteria with TC-* IDs in `acceptance-criteria.md`  
- PROMPT entry format in `ai-prompts/` (task ID, type, human decision, files affected, validation)  
- Root lifecycle docs (`requirements-analysis.md`, `implementation-plan.md`, `debugging-notes.md`, `code-review-notes.md`) for assessment handoff  

### What I would carry to the next project

Spec-driven gates beat ad-hoc prompting. AI accelerates scaffolding and test generation, but **human judgment** remains essential for approval boundaries, exact error messages, rejecting workarounds, and re-running tests in a real environment. The durable artifact is not only the code — it is the **traceable record of what was proposed, accepted, rejected, and verified**.
