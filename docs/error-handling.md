# Error Handling Strategy

**Task:** TASK-004 (Error Handling & Validation Strategy)  
**Spec reference:** [spec.md](../tool-specific/cursor-workflow/spec.md) §3.1, §3.2, §5.3, §6.3

## Error Response Contract

All API error responses (4xx, 5xx) use this envelope:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable summary",
    "details": [{ "field": "title", "message": "..." }]
  }
}
```

- `details` is omitted when empty.
- Success responses (200/201) return resource bodies directly.

## Error Taxonomy

| Scenario | HTTP | `error.code` |
|----------|------|--------------|
| Validation failure | 400 | `VALIDATION_ERROR` |
| Invalid state transition | 400 | `INVALID_TRANSITION` |
| Invalid user reference | 400 | `INVALID_USER_REFERENCE` |
| Invalid ticket reference | 400 | `INVALID_TICKET_REFERENCE` |
| Malformed JSON / bad request | 400 | `BAD_REQUEST` |
| Resource not found | 404 | `NOT_FOUND` |
| Unknown route | 404 | `ROUTE_NOT_FOUND` |
| Database client error | 400 | `DATABASE_ERROR` |
| Unexpected server error | 500 | `INTERNAL_ERROR` |

## Application Error Types

Located in `backend/src/errors/`:

- `ValidationError`, `InvalidTransitionError`, `NotFoundError`
- `InvalidUserReferenceError`, `InvalidTicketReferenceError`
- `BadRequestError`, `DatabaseError`, `InternalError`

Services throw these errors; `errorHandler` middleware formats responses.

## Validation Strategy

| Module | Purpose |
|--------|---------|
| `validators/common.ts` | Shared helpers |
| `validators/ticket.validator.ts` | Ticket create/update (TASK-006) |
| `validators/comment.validator.ts` | Comment create (TASK-006) |
| `validators/query.validator.ts` | List query params (TASK-006) |

## Middleware

| Middleware | Role |
|------------|------|
| `jsonSyntaxErrorHandler` | Invalid JSON → 400 `BAD_REQUEST` |
| `notFoundHandler` | Unknown routes → 404 `ROUTE_NOT_FOUND` |
| `errorHandler` | Maps all errors to standard envelope |
| `asyncHandler` | Forwards async rejections to error handler |

## Logging

| Status | Level | Content |
|--------|-------|---------|
| 4xx | `warn` | code, message, method, path |
| 5xx | `error` | stack trace, method, path |

## Example Payloads

See TASK-004 design document or throw errors in services and inspect responses.

## Downstream Usage (TASK-006)

```typescript
import { NotFoundError, InvalidTransitionError } from '../errors/index.js';
import { validateCreateTicketInput } from '../validators/ticket.validator.js';

validateCreateTicketInput(req.body);
// service throws NotFoundError / InvalidTransitionError as needed
```

## References

- [backend-architecture.md](./backend-architecture.md)
- [acceptance-criteria.md](../tool-specific/cursor-workflow/acceptance-criteria.md) AC-011
