# Test Strategy

**Spec:** [spec.md §7](./tool-specific/cursor-workflow/spec.md)  
**Acceptance criteria:** [acceptance-criteria.md](./tool-specific/cursor-workflow/acceptance-criteria.md)  
**AI testing prompts:** [ai-prompts/testing.md](./ai-prompts/testing.md)

---

## Goals

1. Prove **state machine rules** at domain and HTTP layers
2. Verify **CRUD**, comments, search/filter against real MongoDB
3. Confirm **validation** and **persistence** (data survives reconnect)
4. Map tests to **TC-*** IDs for traceability

---

## Test pyramid (as implemented)

| Layer | Location | Count (approx.) | Runner |
|-------|----------|-----------------|--------|
| Domain unit | `backend/src/domain/stateMachine.test.ts` | 32 | Node `node:test` |
| Validator unit | `backend/src/validators/*.test.ts` | 11 | Node `node:test` |
| Integration | `backend/src/test/integration/*.test.ts` | 33 | Node `node:test` + HTTP client |

**Total:** 76 tests via `npm test` (root) → `npm run test -w backend`.

---

## Integration test infrastructure

| File | Role |
|------|------|
| `backend/src/test/setup/register.ts` | Sets `NODE_ENV=test`, `TEST_MONGODB_URI` |
| `backend/src/test/setup/testDb.ts` | Connect, clear collections between suites |
| `backend/src/test/setup/httpClient.ts` | HTTP helpers against Express app |
| `backend/src/test/setup/fixtures.ts` | Create users/tickets in DB |
| `backend/src/test/setup/testContext.ts` | Shared app + DB lifecycle |

**Isolation:** `--test-concurrency=1` on integration script to prevent parallel files mutating the same test database.

---

## Integration suites

| File | Coverage |
|------|----------|
| `transitions.valid.test.ts` | All valid status paths (TC-TRANS-VALID-*) |
| `transitions.invalid.test.ts` | Invalid transitions, terminal states (TC-TRANS-INVALID-*) |
| `tickets.integration.test.ts` | CRUD, comments, search/filter, validation |
| `persistence.test.ts` | Write → disconnect → reconnect → read |

---

## Unit suites

| File | Coverage |
|------|------|
| `stateMachine.test.ts` | Pure transition logic |
| `ticket.validator.test.ts` | Create/update payload rules |
| `comment.validator.test.ts` | Comment payload rules |
| `query.validator.test.ts` | List query params (pagination, status, q) |

---

## Environment requirements

- MongoDB running locally
- `TEST_MONGODB_URI` default: `mongodb://localhost:27017/support-tickets-test`
- Documented in `backend/.env.example`

Tests **do not** use production/dev database name by default.

---

## Scripts outside `npm test`

| Script | Purpose |
|--------|---------|
| `npm run smoke:api -w backend` | Manual smoke after deploy/local start |
| `npm run verify:errors -w backend` | Spot-check error envelope samples |

These are supplementary, not counted in the 76 automated tests.

---

## Gaps and follow-ups

| Gap | Notes |
|-----|-------|
| Frontend unit/E2E | Not implemented; manual UI verification only |
| Dedicated `GET /api/users` integration test | Users exercised indirectly via ticket/comment fixtures |
| CI pipeline | No GitHub Actions config in repo at documentation time |
| Root `tests/` folder | Tests live under `backend/src/test/` per project layout |

---

## Traceability

Test descriptions embed TC-* and AC-* references where applicable. Full matrix cross-link: [ai-prompts/documentation.md](./ai-prompts/documentation.md).

Results: [test-results.md](./test-results.md).
