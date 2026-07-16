# Tool Workflow — Cursor AI-Assisted Development

**Project:** Support Ticket Management System  
**Canonical rules:** [tool-specific/cursor-workflow/cursor-rules-or-instructions.mdc](./tool-specific/cursor-workflow/cursor-rules-or-instructions.mdc)  
**Detailed prompt history:** [ai-prompts/](./ai-prompts/)

---

## Document hierarchy

| Priority | Location | Role |
|----------|----------|------|
| 1 | `tool-specific/cursor-workflow/project-context.md` | Business context, constraints, success criteria |
| 2 | `tool-specific/cursor-workflow/spec.md` | Functional/non-functional requirements, data model, API, testing |
| 3 | `tool-specific/cursor-workflow/tasks.md` | Sequential TASK-001–010 plan |
| 4 | `tool-specific/cursor-workflow/acceptance-criteria.md` | AC-001–AC-012, TC-* test IDs |
| 5 | Root lifecycle docs + `ai-prompts/` | Assessment summaries and interaction history |

---

## Workflow pattern used

1. **Author workflow docs** (spec, tasks, acceptance criteria, cursor rules) — no application code.
2. **Analysis gate** — AI summarizes requirements; human confirms before coding.
3. **Per task:** read docs → design/plan → **human approval** → implement → verify completion criteria → wait before next task.
4. **Meta-documentation** — TASK-010 (`ai-prompts/`) and root lifecycle docs (this assessment pass).

---

## Task execution order (actual)

| Task | Focus | Status |
|------|-------|--------|
| TASK-001 | Repository setup | ✅ |
| TASK-002 | MongoDB, models, seed | ✅ |
| TASK-003 | Backend architecture | ✅ |
| TASK-004 | Error handling & validation | ✅ |
| TASK-005 | State machine (domain) | ✅ |
| TASK-006 | Backend REST API | ✅ |
| TASK-007 | Frontend | ✅ |
| TASK-008 | Integration & unit testing | ✅ |
| TASK-009 | README | ✅ (may need refresh for TASK-008 `npm test`) |
| TASK-010 | AI prompt history | ✅ |

---

## AI interaction categories

| Category | Location |
|----------|----------|
| Planning | `ai-prompts/planning.md` |
| Design | `ai-prompts/design.md` |
| Implementation | `ai-prompts/implementation.md` |
| Testing | `ai-prompts/testing.md` |
| Debugging | `ai-prompts/debugging.md` |
| Code review | `ai-prompts/code-review.md` |
| Documentation | `ai-prompts/documentation.md` |

---

## Human approval gates (examples)

- Project analysis before TASK-001 implementation
- TASK-002 plan approval with seed-only constraints
- TASK-003 architecture approval before layer wiring
- TASK-005/006/007 design approval before implementation
- TASK-008 testing plan approval before test harness
- Explicit **“Do not start TASK-N+1”** boundaries enforced in prompts

---

## Principles followed

- Spec-driven development; smallest correct change per task
- Backend authoritative for validation and state machine
- No fabricated prompts, test results, or outcomes in `ai-prompts/`
- Exact prompts from transcript when available; otherwise labeled **Prompt Summary**

See [final-ai-usage-summary.md](./final-ai-usage-summary.md) for consolidated AI usage outcomes.
