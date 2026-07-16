import type { TicketStatus } from '../api/types.js';

/** UX-only mirror of backend §5.2 — backend remains authoritative. */
const ALLOWED_NEXT: Record<TicketStatus, TicketStatus[]> = {
  Open: ['In Progress', 'Cancelled'],
  'In Progress': ['Resolved', 'Cancelled'],
  Resolved: ['Closed'],
  Closed: [],
  Cancelled: [],
};

export const TICKET_STATUSES: TicketStatus[] = [
  'Open',
  'In Progress',
  'Resolved',
  'Closed',
  'Cancelled',
];

export const TICKET_PRIORITIES = ['Low', 'Medium', 'High'] as const;

export function getAllowedNextStatuses(current: TicketStatus): TicketStatus[] {
  return ALLOWED_NEXT[current] ?? [];
}

export function isTerminalStatus(status: TicketStatus): boolean {
  return status === 'Closed' || status === 'Cancelled';
}
