import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { Ticket } from '../../models/Ticket.js';
import { advanceTicketTo, createOpenTicket } from '../setup/fixtures.js';
import { getErrorCode } from '../setup/httpClient.js';
import {
  resetTicketData,
  setupIntegrationContext,
  teardownIntegrationContext,
  type IntegrationContext,
} from '../setup/testContext.js';

describe('§7.1 AC-006 — invalid status transitions', () => {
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

  async function assertStatusUnchanged(
    ticketId: string,
    expectedStatus: string,
    patchBody: Record<string, unknown>,
  ): Promise<void> {
    const before = await Ticket.findById(ticketId).lean();
    assert.ok(before);

    const patchRes = await ctx.api.patch(`/api/tickets/${ticketId}`, patchBody);
    assert.equal(patchRes.status, 400);

    const after = await Ticket.findById(ticketId).lean();
    assert.ok(after);
    assert.equal(after.status, expectedStatus);
    assert.equal(before.status, after.status);
  }

  it('TC-TRANS-INVALID-001 — Open → Closed returns 400 and status unchanged', async () => {
    const ticketId = await createOpenTicket(ctx.api, ctx.users.engineerId);
    const before = await Ticket.findById(ticketId).lean();
    assert.ok(before);

    const patchRes = await ctx.api.patch(`/api/tickets/${ticketId}`, {
      status: 'Closed',
      title: 'Should not persist',
    });
    assert.equal(patchRes.status, 400);
    assert.equal(getErrorCode(patchRes.body), 'INVALID_TRANSITION');

    const after = await Ticket.findById(ticketId).lean();
    assert.ok(after);
    assert.equal(after.status, 'Open');
    assert.notEqual(after.title, 'Should not persist');
  });

  it('TC-TRANS-INVALID-002 — Resolved → Open returns 400 and status unchanged', async () => {
    const ticketId = await createOpenTicket(ctx.api, ctx.users.engineerId);
    await advanceTicketTo(ctx.api, ticketId, 'Resolved');
    await assertStatusUnchanged(ticketId, 'Resolved', { status: 'Open' });
    assert.equal(getErrorCode((await ctx.api.patch(`/api/tickets/${ticketId}`, { status: 'Open' })).body), 'INVALID_TRANSITION');
  });

  it('TC-TRANS-INVALID-003 — Closed → Open returns 400 (terminal outbound)', async () => {
    const ticketId = await createOpenTicket(ctx.api, ctx.users.engineerId);
    await advanceTicketTo(ctx.api, ticketId, 'Closed');
    await assertStatusUnchanged(ticketId, 'Closed', { status: 'Open' });
    assert.equal(getErrorCode((await ctx.api.patch(`/api/tickets/${ticketId}`, { status: 'Open' })).body), 'INVALID_TRANSITION');
  });

  it('TC-TRANS-INVALID-004 — Cancelled → In Progress returns 400 (terminal outbound)', async () => {
    const ticketId = await createOpenTicket(ctx.api, ctx.users.engineerId);
    await advanceTicketTo(ctx.api, ticketId, 'Cancelled');
    await assertStatusUnchanged(ticketId, 'Cancelled', { status: 'In Progress' });
    assert.equal(getErrorCode((await ctx.api.patch(`/api/tickets/${ticketId}`, { status: 'In Progress' })).body), 'INVALID_TRANSITION');
  });

  it('TC-TRANS-INVALID-005 — unknown status value returns 400 and status unchanged', async () => {
    const ticketId = await createOpenTicket(ctx.api, ctx.users.engineerId);
    await assertStatusUnchanged(ticketId, 'Open', { status: 'Reopened' });
    assert.equal(getErrorCode((await ctx.api.patch(`/api/tickets/${ticketId}`, { status: 'Reopened' })).body), 'VALIDATION_ERROR');
  });

  it('TC-TRANS-INVALID-006 — In Progress → Open returns 400 and status unchanged', async () => {
    const ticketId = await createOpenTicket(ctx.api, ctx.users.engineerId);
    await ctx.api.patch(`/api/tickets/${ticketId}`, { status: 'In Progress' });
    await assertStatusUnchanged(ticketId, 'In Progress', { status: 'Open' });
  });

  it('TC-TRANS-INVALID-007 — Open → Open self-transition returns 400 and status unchanged', async () => {
    const ticketId = await createOpenTicket(ctx.api, ctx.users.engineerId);
    await assertStatusUnchanged(ticketId, 'Open', { status: 'Open' });
    assert.equal(getErrorCode((await ctx.api.patch(`/api/tickets/${ticketId}`, { status: 'Open' })).body), 'INVALID_TRANSITION');
  });
});
