/** User roles per spec §4.1 */
export const USER_ROLES = ['Admin', 'Support Engineer', 'Agent'] as const;
export type UserRole = (typeof USER_ROLES)[number];

/** Ticket priority per spec §4.2 */
export const TICKET_PRIORITIES = ['Low', 'Medium', 'High'] as const;
export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

/** Ticket status per spec §4.2 and §5 */
export const TICKET_STATUSES = [
  'Open',
  'In Progress',
  'Resolved',
  'Closed',
  'Cancelled',
] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];
