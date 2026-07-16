import { InvalidTransitionError } from '../errors/AppError.js';
import { validateTransition } from '../domain/stateMachine.js';
import type { TicketStatus } from '../models/enums.js';

/** Maps domain transition validation to HTTP-layer InvalidTransitionError. */
export function assertValidStatusTransition(from: TicketStatus, to: TicketStatus): void {
  const result = validateTransition(from, to);

  if (!result.valid) {
    throw new InvalidTransitionError(result.reason ?? 'Invalid status transition', [
      { field: 'status', message: result.reason ?? 'Invalid status transition' },
    ]);
  }
}
