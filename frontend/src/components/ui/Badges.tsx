import type { TicketPriority, TicketStatus } from '../../api/types.js';

const STATUS_CLASS: Record<TicketStatus, string> = {
  Open: 'status-open',
  'In Progress': 'status-in-progress',
  Resolved: 'status-resolved',
  Closed: 'status-closed',
  Cancelled: 'status-cancelled',
};

export function StatusBadge({ status }: { status: TicketStatus }) {
  return <span className={`badge ${STATUS_CLASS[status]}`}>{status}</span>;
}

const PRIORITY_CLASS: Record<TicketPriority, string> = {
  Low: 'priority-low',
  Medium: 'priority-medium',
  High: 'priority-high',
};

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  return <span className={`badge ${PRIORITY_CLASS[priority]}`}>{priority}</span>;
}
