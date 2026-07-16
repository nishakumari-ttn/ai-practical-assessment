import type { TicketStatus } from '../../models/enums.js';
import { User } from '../../models/User.js';
import type { ApiClient } from './httpClient.js';

export interface SeedUsers {
  adminId: string;
  engineerId: string;
  agentId: string;
}

const SEED_USERS = [
  { name: 'Admin User', email: 'admin@support.local', role: 'Admin' as const },
  { name: 'Support Engineer', email: 'engineer@support.local', role: 'Support Engineer' as const },
  { name: 'Agent User', email: 'agent@support.local', role: 'Agent' as const },
];

export async function seedTestUsers(): Promise<SeedUsers> {
  for (const user of SEED_USERS) {
    const existing = await User.findOne({ email: user.email });
    if (existing === null) {
      await User.create(user);
    }
  }

  const admin = await User.findOne({ email: 'admin@support.local' }).lean();
  const engineer = await User.findOne({ email: 'engineer@support.local' }).lean();
  const agent = await User.findOne({ email: 'agent@support.local' }).lean();

  if (!admin || !engineer || !agent) {
    throw new Error('Failed to seed test users');
  }

  return {
    adminId: admin._id.toString(),
    engineerId: engineer._id.toString(),
    agentId: agent._id.toString(),
  };
}

export async function createOpenTicket(
  api: ApiClient,
  createdBy: string,
  overrides: { title?: string; description?: string; priority?: string; assignedTo?: string } = {},
): Promise<string> {
  const res = await api.post<{ id: string; status: string }>('/api/tickets', {
    title: overrides.title ?? 'Integration test ticket',
    description: overrides.description ?? 'Created for TASK-008 integration tests',
    createdBy,
    ...overrides,
  });

  if (res.status !== 201) {
    throw new Error(`Expected 201 creating ticket, got ${res.status}: ${JSON.stringify(res.body)}`);
  }

  if (res.body.status !== 'Open') {
    throw new Error(`New ticket must be Open, got ${res.body.status}`);
  }

  return res.body.id;
}

/** Advances a ticket through valid transitions only. */
export async function advanceTicketTo(
  api: ApiClient,
  ticketId: string,
  target: TicketStatus,
): Promise<void> {
  const paths: Record<TicketStatus, TicketStatus[]> = {
    Open: [],
    'In Progress': ['In Progress'],
    Resolved: ['In Progress', 'Resolved'],
    Closed: ['In Progress', 'Resolved', 'Closed'],
    Cancelled: [],
  };

  if (target === 'Cancelled') {
    const detail = await api.get<{ status: TicketStatus }>(`/api/tickets/${ticketId}`);
    const current = detail.body.status;

    if (current === 'Open') {
      const res = await api.patch(`/api/tickets/${ticketId}`, { status: 'Cancelled' });
      if (res.status !== 200) {
        throw new Error(`Failed Open → Cancelled: ${res.status}`);
      }
      return;
    }

    if (current === 'In Progress') {
      const res = await api.patch(`/api/tickets/${ticketId}`, { status: 'Cancelled' });
      if (res.status !== 200) {
        throw new Error(`Failed In Progress → Cancelled: ${res.status}`);
      }
      return;
    }

    throw new Error(`Cannot advance to Cancelled from ${current}`);
  }

  for (const step of paths[target]) {
    const res = await api.patch(`/api/tickets/${ticketId}`, { status: step });
    if (res.status !== 200) {
      throw new Error(`Failed transition to ${step}: ${res.status}`);
    }
  }
}
