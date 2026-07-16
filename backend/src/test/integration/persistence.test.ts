import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { after, before, beforeEach, describe, it } from 'node:test';
import { connectDatabase } from '../../config/database.js';
import { Comment } from '../../models/Comment.js';
import { Ticket } from '../../models/Ticket.js';
import { createOpenTicket } from '../setup/fixtures.js';
import { getTestMongoUri } from '../setup/testDb.js';
import {
  resetTicketData,
  setupIntegrationContext,
  teardownIntegrationContext,
  type IntegrationContext,
} from '../setup/testContext.js';

describe('§7.2 AC-010 — MongoDB persistence', () => {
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

  it('TC-PERSIST-001 — ticket survives disconnect and reconnect', async () => {
    const ticketId = await createOpenTicket(ctx.api, ctx.users.engineerId, {
      title: 'Persistence ticket',
    });

    await ctx.api.patch(`/api/tickets/${ticketId}`, { status: 'In Progress' });

    await mongoose.disconnect();

    const uri = getTestMongoUri();
    await connectDatabase(uri);

    const getRes = await ctx.api.get<{ id: string; status: string; title: string }>(
      `/api/tickets/${ticketId}`,
    );
    assert.equal(getRes.status, 200);
    assert.equal(getRes.body.id, ticketId);
    assert.equal(getRes.body.status, 'In Progress');
    assert.equal(getRes.body.title, 'Persistence ticket');

    const doc = await Ticket.findById(ticketId).lean();
    assert.ok(doc);
    assert.equal(doc.status, 'In Progress');
  });

  it('TC-PERSIST-002 — comments survive disconnect and reconnect', async () => {
    const ticketId = await createOpenTicket(ctx.api, ctx.users.engineerId);

    await ctx.api.post(`/api/tickets/${ticketId}/comments`, {
      message: 'Persistent comment',
      createdBy: ctx.users.agentId,
    });

    await mongoose.disconnect();
    await connectDatabase(getTestMongoUri());

    const detail = await ctx.api.get<{ comments: Array<{ message: string }> }>(
      `/api/tickets/${ticketId}`,
    );
    assert.equal(detail.status, 200);
    assert.ok(detail.body.comments.some((c) => c.message === 'Persistent comment'));

    const count = await Comment.countDocuments({ ticketId });
    assert.ok(count >= 1);
  });

  it('TC-PERSIST-003 — list count consistent after reconnect', async () => {
    await createOpenTicket(ctx.api, ctx.users.engineerId, { title: 'Persist list A' });
    await createOpenTicket(ctx.api, ctx.users.engineerId, { title: 'Persist list B' });

    const beforeList = await ctx.api.get<{ pagination: { total: number } }>('/api/tickets');
    assert.equal(beforeList.status, 200);
    const totalBefore = beforeList.body.pagination.total;

    await mongoose.disconnect();
    await connectDatabase(getTestMongoUri());

    const afterList = await ctx.api.get<{ pagination: { total: number } }>('/api/tickets');
    assert.equal(afterList.status, 200);
    assert.equal(afterList.body.pagination.total, totalBefore);
    assert.ok(afterList.body.pagination.total >= 2);
  });
});
