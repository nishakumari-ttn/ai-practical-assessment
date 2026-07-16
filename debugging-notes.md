# Debugging Notes

**Evidence sources:** [ai-prompts/debugging.md](./ai-prompts/debugging.md), [ai-prompts/testing.md](./ai-prompts/testing.md) (PROMPT-032b), [test-results.md](./test-results.md), [reflection.md](./reflection.md)  
**Transcript:** [23acdd6b-8893-4e59-a3d2-ae36c53c6a1f](C:\Users\Nisha Kumari\.cursor\projects\d-support-ticket-managment-sytem\agent-transcripts\23acdd6b-8893-4e59-a3d2-ae36c53c6a1f\23acdd6b-8893-4e59-a3d2-ae36c53c6a1f\23acdd6b-8893-4e59-a3d2-ae36c53c6a1f.jsonl)

This document records **verified** debugging incidents from development. Each entry maps to a documented Cursor interaction (PROMPT-*) or a recorded test-run failure with a confirmed fix in the repository.

**Verified entries:** 3 (MongoDB visibility, CORS PATCH preflight, integration test isolation).  
No additional runtime debugging incidents are recorded in `ai-prompts/` beyond these.

---

## Issue 1 — MongoDB database not visible in Compass after TASK-002

**Task:** TASK-002 | **Prompt:** PROMPT-014 | **Transcript line:** 75

### Problem

After completing TASK-001 and TASK-002, the `support-tickets` database did not appear in MongoDB Compass despite:

```
MONGODB_URI=mongodb://localhost:27017/support-tickets
```

The backend appeared configured, but Compass showed no `support-tickets` database.

### How I Investigated

Diagnosis-only request — no code changes permitted. Verification checklist from the prompt:

1. Whether the backend connects to MongoDB successfully
2. Whether `process.env.MONGODB_URI` is used
3. Whether `.env` loads correctly
4. Whether connection initializes on backend start
5. Whether User, Ticket, and Comment models are registered
6. Whether the seed script exists
7. Whether the seed script had been executed
8. Whether the seed script inserts User documents
9. Whether the seed uses the same URI
10. Whether connection/seed errors were hidden

**Code inspected:** `backend/src/config/database.ts`, env loading, Mongoose models, `backend/src/scripts/seed.ts`.

### How AI Helped

Cursor traced the connection and seed flow and explained MongoDB behavior: **a database is created on first write**, not on connection alone. An empty connection does not materialize a visible database in Compass.

AI also confirmed:

- `MONGODB_URI` is read from environment with a sensible default
- Models and seed script were implemented correctly
- The seed script had **not** been run as part of normal backend startup

**AI suggestion:** Run `npm run seed -w backend` to insert User documents and create the database.

**Human decision:**

- **Accepted:** Diagnosis and seed command
- **Rejected:** Code changes in this turn (explicitly forbidden by prompt)

### What I Validated

- Source inspection confirmed connection logic and seed script target the configured URI
- Seed command documented in prompt history as the intended fix path
- README and TASK-002 completion criteria later document the same seed flow

### Final Fix

**Root cause:** No write had occurred to `support-tickets`; the seed script had not been executed.

**Fix:** Run the idempotent user seed (no application code change in PROMPT-014):

```bash
npm run seed -w backend
```

This inserts three seeded users and creates the database on first write. Compass then shows `support-tickets` after refresh.

---

## Issue 2 — CORS blocked PATCH requests from the React frontend

**Task:** TASK-007 | **Prompts:** PROMPT-027, PROMPT-028, PROMPT-029 | **Transcript lines:** 178, 188, 200

### Problem

Status updates and ticket edits from the Vite dev server (`http://localhost:5173`) failed when calling the API (`http://localhost:3001/api`).

**Initial report (PROMPT-027):** Generic CORS error when fetching:

```
http://localhost:3001/api/tickets/6a578076693a80420b06b023
```

**Exact browser error (PROMPT-028):**

```
Access to fetch at 'http://localhost:3001/api/tickets/6a578076693a80420b06b023'
from origin 'http://localhost:5173' has been blocked by CORS policy:
Method PATCH is not allowed by Access-Control-Allow-Methods in preflight response.

client.ts:16  PATCH http://localhost:3001/api/tickets/... net::ERR_FAILED
```

Ticket status transitions and field updates use `PATCH`; the UI could not persist changes from the browser.

### How I Investigated

**PROMPT-027 (diagnose only):**

- Confirmed `cors()` middleware was already present in `backend/src/app.ts`
- Confirmed cross-origin calls from Vite `:5173` to API `:3001` are expected
- Ruled in: backend not running, wrong API URL, stale process
- Suggested `GET /api/health` check

Issue persisted — generic “CORS error” was insufficient without the PATCH-specific console message.

**PROMPT-028 (diagnose only):**

- Focused on **OPTIONS preflight** for `PATCH`
- Compared `Access-Control-Allow-Methods` in preflight response against frontend `PATCH` usage in `frontend/src/api/client.ts` and ticket update calls

### How AI Helped

| Prompt | AI contribution | Human decision |
|--------|-----------------|----------------|
| **PROMPT-027** | Confirmed CORS middleware exists; listed environmental causes | Accepted diagnose-only; **no code change** — issue not fully resolved |
| **PROMPT-028** | Identified root cause: preflight response missing `PATCH` in `Access-Control-Allow-Methods` despite default `cors()`. Proposed **Option A** (explicit `corsOptions` + `app.options`) and **Option B** (browser workaround) | **Accepted** root-cause analysis; **rejected** Option B as permanent fix |
| **PROMPT-029** | Implemented Option A in `backend/src/app.ts` | **Accepted** explicit server-side CORS config (user prompt: “implement option A”) |

### What I Validated

- OPTIONS preflight response includes `PATCH` in `Access-Control-Allow-Methods` after fix
- `PATCH` ticket updates from the frontend succeed (status transitions unblocked)
- Current `backend/src/app.ts` retains explicit `corsOptions` with origins `localhost:5173` / `127.0.0.1:5173` and methods including `PATCH` and `OPTIONS`

### Final Fix

**Root cause:** Default `cors()` did not expose `PATCH` in the preflight `Access-Control-Allow-Methods` response, so the browser blocked status update requests before they reached route handlers.

**Fix applied in `backend/src/app.ts`:**

- Explicit `corsOptions` with allowed dev origins
- `methods` array including `PATCH` and `OPTIONS`
- `allowedHeaders: ['Content-Type']`
- `app.options(/.*/, cors(corsOptions))` for preflight handling

**Files changed:** `backend/src/app.ts` (PROMPT-029)

---

## Issue 3 — Integration tests failed when run in parallel (TASK-008)

**Task:** TASK-008 | **Prompt:** PROMPT-032b | **Documented in:** [ai-prompts/testing.md](./ai-prompts/testing.md), [test-results.md](./test-results.md)

### Problem

On the **first full integration test run** after implementing the TASK-008 harness, **14 integration tests failed**. Unit tests passed; failures were isolated to integration suites sharing one MongoDB test database.

Symptoms were inconsistent pass/fail depending on run order — characteristic of shared-state races between parallel test files.

### How I Investigated

- Ran `npm run test -w backend` after adding integration suites under `backend/src/test/integration/`
- Compared failing tests across `transitions.valid.test.ts`, `transitions.invalid.test.ts`, `tickets.integration.test.ts`, and `persistence.test.ts`
- Observed multiple files mutating the same collections in `support-tickets-test` concurrently (Node test runner default parallelism)
- Reviewed harness setup in `backend/src/test/setup/testDb.ts` and `testContext.ts` (collection cleanup between suites)

### How AI Helped

During PROMPT-032b implementation, Cursor:

- Built the integration harness with isolated `TEST_MONGODB_URI` (default `support-tickets-test`)
- After the first run reported **14 failures**, identified parallel test-file execution against a **shared test database** as the cause
- Proposed limiting integration concurrency and consolidating shared setup patterns

**Human decision:**

- **Accepted:** `--test-concurrency=1` on the integration script and harness consolidation
- **Modified:** Used fetch-based HTTP client (matching existing `smoke-api.ts` pattern) instead of adding Supertest — test approach choice, not a bug fix
- **Rejected:** Treating smoke script alone as sufficient for §7.1 (full integration suite still required)

### What I Validated

- Re-ran full suite after concurrency fix: **76/76 passed** (43 unit + 33 integration) per [test-results.md](./test-results.md) (July 2026 session, MongoDB required)
- `backend/package.json` integration script includes `--test-concurrency=1`:

  ```
  test:integration → node ... --test --test-concurrency=1 src/test/integration/**/*.test.ts
  ```

- Integration suites cover valid transitions, invalid transitions, CRUD, comments, search/filter, and persistence

### Final Fix

**Root cause:** Parallel integration test files concurrently read/wrote the same MongoDB test collections, causing flaky failures and data collisions.

**Fix:**

1. Set `--test-concurrency=1` in `backend/package.json` `test:integration` script
2. Consolidated shared lifecycle in `backend/src/test/setup/testContext.ts` and collection cleanup in `testDb.ts`
3. Minor `backend/src/config/database.ts` adjustment for test URI and suppressed logs in test mode (per PROMPT-032b file list)

**Files changed (harness):** `backend/package.json`, `backend/src/test/setup/*`, `backend/src/config/database.ts`, integration test files

**Validation command:**

```bash
npm test
```

Documented outcome: 76/76 pass when MongoDB is available at `TEST_MONGODB_URI`.

---

## Issues not documented (no verified debugging record)

The following were **not** recorded as debugging incidents in `ai-prompts/debugging.md` or test results:

| Topic | Status |
|-------|--------|
| Authentication bugs | Not applicable — auth not implemented |
| Production deployment failures | Out of scope |
| Ticket/comment data corruption in dev | No recorded incident beyond Issue 3 (resolved) |
| Validator or API logic defects fixed during TASK-004–006 | Addressed in implementation/review prompts, not separate debugging entries |
| TASK-001 compliance re-review (PROMPT-010/011) | Code review, not runtime debugging |

If additional debugging occurred outside the indexed prompt history, it is **not** included here to avoid fabrication.

---

## Debugging patterns observed

| Pattern | Example |
|---------|---------|
| Diagnose before changing code | PROMPT-014, PROMPT-027, PROMPT-028 |
| Exact browser/console error required for root cause | PATCH preflight message (PROMPT-028) vs generic CORS (PROMPT-027) |
| Minimal targeted fix | CORS config only in `app.ts` (PROMPT-029) |
| Re-run automated suite after harness change | 14 failures → 76/76 after `--test-concurrency=1` |
| Human accept/reject logged | Option A accepted, Option B rejected; no code in diagnose-only turns |

**Further reference:** Error envelope behavior and sample payloads — [docs/error-handling.md](./docs/error-handling.md); supplementary checks — `npm run verify:errors -w backend`, `npm run smoke:api -w backend`.
