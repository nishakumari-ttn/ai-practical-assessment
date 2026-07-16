import { TICKET_PRIORITIES, TICKET_STATUSES } from '../models/enums.js';
import {
  collectValidationErrors,
  isNonEmptyString,
  isValidEnum,
  throwIfValidationErrors,
} from './common.js';

export interface CreateTicketInput {
  title?: unknown;
  description?: unknown;
  priority?: unknown;
  status?: unknown;
  createdBy?: unknown;
  assignedTo?: unknown;
}

export interface UpdateTicketInput {
  title?: unknown;
  description?: unknown;
  priority?: unknown;
  status?: unknown;
  assignedTo?: unknown;
}

/** Validates ticket creation payload. */
export function validateCreateTicketInput(input: CreateTicketInput): void {
  const details = collectValidationErrors([
    isNonEmptyString(input.title)
      ? null
      : { field: 'title', message: 'Title is required and cannot be empty' },
    isNonEmptyString(input.description)
      ? null
      : { field: 'description', message: 'Description is required and cannot be empty' },
    input.priority === undefined || isValidEnum(input.priority, TICKET_PRIORITIES)
      ? null
      : { field: 'priority', message: 'Priority must be Low, Medium, or High' },
    typeof input.createdBy === 'string'
      ? null
      : { field: 'createdBy', message: 'createdBy is required' },
    input.status === undefined
      ? null
      : {
          field: 'status',
          message: 'Status cannot be set on create; new tickets are always Open',
        },
    input.assignedTo === undefined || input.assignedTo === null || typeof input.assignedTo === 'string'
      ? null
      : { field: 'assignedTo', message: 'assignedTo must be a user id or null' },
  ]);

  throwIfValidationErrors(details);
}

/** Validates ticket update payload field shapes and enums. */
export function validateUpdateTicketInput(input: UpdateTicketInput): void {
  const details = collectValidationErrors([
    input.title !== undefined && !isNonEmptyString(input.title)
      ? { field: 'title', message: 'Title cannot be empty' }
      : null,
    input.description !== undefined && !isNonEmptyString(input.description)
      ? { field: 'description', message: 'Description cannot be empty' }
      : null,
    input.priority !== undefined && !isValidEnum(input.priority, TICKET_PRIORITIES)
      ? { field: 'priority', message: 'Priority must be Low, Medium, or High' }
      : null,
    input.status !== undefined && !isValidEnum(input.status, TICKET_STATUSES)
      ? { field: 'status', message: 'Status must be a valid ticket status' }
      : null,
    input.assignedTo === undefined || input.assignedTo === null || typeof input.assignedTo === 'string'
      ? null
      : { field: 'assignedTo', message: 'assignedTo must be a user id or null' },
  ]);

  throwIfValidationErrors(details);
}

/** Ensures at least one mutable field is present on PATCH. */
export function validateUpdateTicketHasFields(input: UpdateTicketInput): void {
  const hasField =
    input.title !== undefined ||
    input.description !== undefined ||
    input.priority !== undefined ||
    input.status !== undefined ||
    input.assignedTo !== undefined;

  if (!hasField) {
    throwIfValidationErrors([
      { field: 'body', message: 'At least one field must be provided for update' },
    ]);
  }
}
