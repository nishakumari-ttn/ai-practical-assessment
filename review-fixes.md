# Review Fixes

**Source reviews:** [code-review-notes.md](./code-review-notes.md), [ai-prompts/code-review.md](./ai-prompts/code-review.md)

---

## PROMPT-011 — TASK-001 compliance fixes

**Approved scope:** Documentation and comment corrections only. No TASK-002+ functionality.

| File | Change | Reason |
|------|--------|--------|
| `docs/architecture.md` | Updated planned-additions / task map for 10-task plan | Align with current `tasks.md` |
| `backend/src/index.ts` | Corrected TASK-ID comment | Accurate traceability |
| `frontend/src/main.tsx` | Corrected TASK-ID comment | Accurate traceability |

**Verification:** TASK-001 completion criteria re-checked — all satisfied.

**Explicitly not changed:** Database models, routes, business logic, tests (deferred to later tasks).

---

## PROMPT-029 — CORS fix (from debugging review)

**Approved scope:** Option A — explicit server-side CORS configuration.

| File | Change | Reason |
|------|--------|--------|
| `backend/src/app.ts` | Explicit `corsOptions`, PATCH in allowed methods, OPTIONS handler | Fix PATCH preflight failure from frontend |

Cross-reference: [debugging-notes.md](./debugging-notes.md).

---

## TASK-008 — Test harness fixes (post-review of failing run)

Not a formal code-review prompt, but a fix after integration test failures:

| File | Change | Reason |
|------|--------|--------|
| `backend/package.json` | `--test-concurrency=1` on integration test script | Prevent parallel DB races |
| `backend/src/test/setup/*` | Harness consolidation | Reliable isolation |
| `backend/src/config/database.ts` | Optional URI + quiet test logging | Test DB support |

Cross-reference: [test-results.md](./test-results.md).

---

## Outstanding items (not fixed in review passes)

| Item | Notes |
|------|-------|
| README TASK-008 sections | Still describe missing integration suite; TASK-008 is complete — update deferred per workflow boundary |
| Root `database/` / `tests/` folders | Structural assessment expectation vs actual layout — documented, not relocated |
| Candidate name/email | Placeholder in [candidate-info.md](./candidate-info.md) |

---

## Fix discipline observed

- Smallest change for stated problem
- No scope expansion beyond approved prompt
- Re-verification after each fix (criteria checklist or test run)
