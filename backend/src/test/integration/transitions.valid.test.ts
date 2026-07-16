import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { Ticket } from '../../models/Ticket.js';
import { createOpenTicket } from '../setup/fixtures.js';
import { getErrorCode } from '../setup/httpClient.js';
import {
  resetTicketData,
  setupIntegrationContext,
  teardownIntegrationContext,
  type IntegrationContext,
} from '../setup/testContext.js';

describe('§7.1 AC-005 — valid status transitions', () => {
  let ctx: IntegrationContext;

  before(async () => {
    ctx = await setupIntegrationContext();
  });

  after(async () => {
    await teardownIntegrationContext(ctx);
  });

  beforeEach(async () => {
    await resetTicketData();
  });

  it('TC-TRANS-VALID-001 — PATCH Open → In Progress persists and GET confirms', async () => {
    const ticketId = await createOpenTicket(ctx.api, ctx.users.engineerId);

    const patchRes = await ctx.api.patch<{ status: string }>(`/api/tickets/${ticketId}`, {
      status: 'In Progress',
    });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.body.status, 'In Progress');

    const getRes = await ctx.api.get<{ status: string }>(`/api/tickets/${ticketId}`);
    assert.equal(getRes.status, 200);
    assert.equal(getRes.body.status, 'In Progress');

    const doc = await Ticket.findById(ticketId).lean();
    assert.ok(doc);
    assert.equal(doc.status, 'In Progress');
  });

  it('TC-TRANS-VALID-002 — PATCH In Progress → Resolved persists and GET confirms', async () => {
    const ticketId = await createOpenTicket(ctx.api, ctx.users.engineerId);
    await ctx.api.patch(`/api/tickets/${ticketId}`, { status: 'In Progress' });

    const patchRes = await ctx.api.patch<{ status: string }>(`/api/tickets/${ticketId}`, {
      status: 'Resolved',
    });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.body.status, 'Resolved');

    const getRes = await ctx.api.get<{ status: string }>(`/api/tickets/${ticketId}`);
    assert.equal(getRes.status, 200);
    assert.equal(getRes.body.status, 'Resolved');

    const doc = await Ticket.findById(ticketId).lean();
    assert.ok(doc);
    assert.equal(doc.status, 'Resolved');
  });

  it('TC-TRANS-VALID-003 — PATCH Resolved → Closed persists and GET confirms', async () => {
    const ticketId = await createOpenTicket(ctx.api, ctx.users.engineerId);
    await ctx.api.patch(`/api/tickets/${ticketId}`, { status: 'In Progress' });
    await ctx.api.patch(`/api/tickets/${ticketId}`, { status: 'Resolved' });

    const patchRes = await ctx.api.patch<{ status: string }>(`/api/tickets/${ticketId}`, {
      status: 'Closed',
    });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.body.status, 'Closed');

    const getRes = await ctx.api.get<{ status: string }>(`/api/tickets/${ticketId}`);
    assert.equal(getRes.status, 200);
    assert.equal(getRes.body.status, 'Closed');

    const doc = await Ticket.findById(ticketId).lean();
    assert.ok(doc);
    assert.equal(doc.status, 'Closed');
  });

  it('TC-TRANS-VALID-004 — PATCH Open → Cancelled persists and GET confirms', async () => {
    const ticketId = await createOpenTicket(ctx.api, ctx.users.engineerId);

    const patchRes = await ctx.api.patch<{ status: string }>(`/api/tickets/${ticketId}`, {
      status: 'Cancelled',
    });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.body.status, 'Cancelled');

    const getRes = await ctx.api.get<{ status: string }>(`/api/tickets/${ticketId}`);
    assert.equal(getRes.status, 200);
    assert.equal(getRes.body.status, 'Cancelled');

    const doc = await Ticket.findById(ticketId).lean();
    assert.ok(doc);
    assert.equal(doc.status, 'Cancelled');
  });

  it('TC-TRANS-VALID-005 — PATCH In Progress → Cancelled persists and GET confirms', async () => {
    const ticketId = await createOpenTicket(ctx.api, ctx.users.engineerId);
    await ctx.api.patch(`/api/tickets/${ticketId}`, { status: 'In Progress' });

    const patchRes = await ctx.api.patch<{ status: string }>(`/api/tickets/${ticketId}`, {
      status: 'Cancelled',
    });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.body.status, 'Cancelled');

    const getRes = await ctx.api.get<{ status: string }>(`/api/tickets/${ticketId}`);
    assert.equal(getRes.status, 200);
    assert.equal(getRes.body.status, 'Cancelled');

    const doc = await Ticket.findById(ticketId).lean();
    assert.ok(doc);
    assert.equal(doc.status, 'Cancelled');
  });
});
