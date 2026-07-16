import { InvalidUserReferenceError, NotFoundError } from '../errors/AppError.js';
import type { TicketPriority } from '../models/enums.js';
import * as ticketRepository from '../repositories/ticket.repository.js';
import * as userRepository from '../repositories/user.repository.js';
import { assertValidObjectId } from '../validators/common.js';
import { validateObjectIdParam } from '../validators/param.validator.js';

export async function assertUserExists(userId: string, field: string): Promise<void> {
  assertValidObjectId(userId, field);
  const user = await userRepository.findUserById(userId);

  if (user === null) {
    throw new InvalidUserReferenceError(field);
  }
}

export async function assertTicketExists(ticketId: string, field = 'id'): Promise<void> {
  validateObjectIdParam(ticketId, field);
  const ticket = await ticketRepository.findTicketById(ticketId);

  if (ticket === null) {
    throw new NotFoundError('Ticket not found');
  }
}

export function resolvePriority(priority: unknown): TicketPriority {
  if (priority === undefined) {
    return 'Medium';
  }

  return priority as TicketPriority;
}
