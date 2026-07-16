import { TICKET_STATUSES, type TicketStatus } from '../models/enums.js';

export interface TransitionResult {
  valid: boolean;
  from: TicketStatus;
  to: TicketStatus;
  allowedTargets?: readonly TicketStatus[];
  reason?: string;
}

const TERMINAL_STATUSES: readonly TicketStatus[] = ['Closed', 'Cancelled'];

const ALLOWED_TRANSITIONS: Record<TicketStatus, readonly TicketStatus[]> = {
  Open: ['In Progress', 'Cancelled'],
  'In Progress': ['Resolved', 'Cancelled'],
  Resolved: ['Closed'],
  Closed: [],
  Cancelled: [],
};

export class TransitionValidationError extends Error {
  readonly result: TransitionResult;

  constructor(result: TransitionResult) {
    super(result.reason ?? 'Invalid status transition');
    this.name = 'TransitionValidationError';
    this.result = result;
  }
}

export function isTicketStatus(value: string): value is TicketStatus {
  return (TICKET_STATUSES as readonly string[]).includes(value);
}

export function isTerminalStatus(status: TicketStatus): boolean {
  return TERMINAL_STATUSES.includes(status);
}

export function getAllowedTransitions(from: TicketStatus): readonly TicketStatus[] {
  return ALLOWED_TRANSITIONS[from];
}

export function isValidTransition(from: TicketStatus, to: TicketStatus): boolean {
  if (from === to) {
    return false;
  }

  if (isTerminalStatus(from)) {
    return false;
  }

  return ALLOWED_TRANSITIONS[from].includes(to);
}

function buildInvalidReason(from: TicketStatus, to: TicketStatus): string {
  if (from === to) {
    return `Self-transition from ${from} to ${to} is not allowed`;
  }

  if (isTerminalStatus(from)) {
    return `No transitions are allowed from terminal state ${from}`;
  }

  const allowed = getAllowedTransitions(from);
  if (allowed.length === 0) {
    return `Transition from ${from} to ${to} is not allowed`;
  }

  return `Transition from ${from} to ${to} is not allowed. Allowed targets: ${allowed.join(', ')}`;
}

export function validateTransition(from: string, to: string): TransitionResult {
  if (!isTicketStatus(from)) {
    return {
      valid: false,
      from: 'Open',
      to: isTicketStatus(to) ? to : 'Open',
      reason: `Unknown status value: ${from}`,
    };
  }

  if (!isTicketStatus(to)) {
    return {
      valid: false,
      from,
      to: 'Open',
      allowedTargets: getAllowedTransitions(from),
      reason: `Unknown status value: ${to}`,
    };
  }

  if (isValidTransition(from, to)) {
    return { valid: true, from, to };
  }

  return {
    valid: false,
    from,
    to,
    allowedTargets: getAllowedTransitions(from),
    reason: buildInvalidReason(from, to),
  };
}

export function assertValidTransition(from: string, to: string): TransitionResult {
  const result = validateTransition(from, to);

  if (!result.valid) {
    throw new TransitionValidationError(result);
  }

  return result;
}
