import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { createOpenTicket } from '../setup/fixtures.js';
import { getErrorCode } from '../setup/httpClient.js';
import {
  resetTicketData,
  setupIntegrationContext,
  teardownIntegrationContext,
  type IntegrationContext,
} from '../setup/testContext.js';

describe('§7.2 — ticket API integration', () => {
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

  describe('AC-001–AC-004 — ticket CRUD and updates', () => {
    it('TC-CREATE-001 — POST /api/tickets creates ticket with Open status', async () => {
      const res = await ctx.api.post<{ id: string; status: string; priority: string }>(
        '/api/tickets',
        {
          title: 'New support request',
          description: 'Detailed issue description',
          createdBy: ctx.users.engineerId,
          priority: 'High',
          assignedTo: ctx.users.agentId,
        },
      );
      assert.equal(res.status, 201);
      assert.equal(res.body.status, 'Open');
      assert.equal(res.body.priority, 'High');
      assert.ok(typeof res.body.id === 'string');
    });

    it('TC-CREATE-002 — empty title returns 400', async () => {
      const res = await ctx.api.post('/api/tickets', {
        title: '   ',
        description: 'Valid description',
        createdBy: ctx.users.engineerId,
      });
      assert.equal(res.status, 400);
      assert.equal(getErrorCode(res.body), 'VALIDATION_ERROR');
    });

    it('TC-CREATE-003 — invalid createdBy returns 400', async () => {
      const res = await ctx.api.post('/api/tickets', {
        title: 'Valid title',
        description: 'Valid description',
        createdBy: '507f1f77bcf86cd799439011',
      });
      assert.equal(res.status, 400);
      assert.equal(getErrorCode(res.body), 'INVALID_USER_REFERENCE');
    });

    it('TC-LIST-001 — GET /api/tickets returns paginated list', async () => {
      await createOpenTicket(ctx.api, ctx.users.engineerId, { title: 'List test ticket' });

      const res = await ctx.api.get<{ data: unknown[]; pagination: { page: number; total: number } }>(
        '/api/tickets',
      );
      assert.equal(res.status, 200);
      assert.ok(Array.isArray(res.body.data));
      assert.ok(res.body.data.length >= 1);
      assert.equal(typeof res.body.pagination.page, 'number');
      assert.ok(res.body.pagination.total >= 1);
    });

    it('TC-DETAIL-001 — GET /api/tickets/:id returns ticket with comments array', async () => {
      const ticketId = await createOpenTicket(ctx.api, ctx.users.engineerId);

      const res = await ctx.api.get<{ id: string; comments: unknown[] }>(`/api/tickets/${ticketId}`);
      assert.equal(res.status, 200);
      assert.equal(res.body.id, ticketId);
      assert.ok(Array.isArray(res.body.comments));
    });

    it('TC-DETAIL-002 — unknown ticket returns 404', async () => {
      const res = await ctx.api.get('/api/tickets/507f1f77bcf86cd799439011');
      assert.equal(res.status, 404);
      assert.equal(getErrorCode(res.body), 'NOT_FOUND');
    });

    it('TC-UPDATE-001 — PATCH updates mutable fields', async () => {
      const ticketId = await createOpenTicket(ctx.api, ctx.users.engineerId);

      const res = await ctx.api.patch<{ title: string }>(`/api/tickets/${ticketId}`, {
        title: 'Updated title',
        description: 'Updated description',
      });
      assert.equal(res.status, 200);
      assert.equal(res.body.title, 'Updated title');
    });

    it('TC-UPDATE-002 — PATCH empty title returns 400', async () => {
      const ticketId = await createOpenTicket(ctx.api, ctx.users.engineerId);

      const res = await ctx.api.patch(`/api/tickets/${ticketId}`, { title: '  ' });
      assert.equal(res.status, 400);
      assert.equal(getErrorCode(res.body), 'VALIDATION_ERROR');
    });
  });

  describe('AC-007 — comments', () => {
    it('TC-COMMENT-001 — POST comment appears on ticket detail', async () => {
      const ticketId = await createOpenTicket(ctx.api, ctx.users.engineerId);

      const createRes = await ctx.api.post(`/api/tickets/${ticketId}/comments`, {
        message: 'Integration test comment',
        createdBy: ctx.users.agentId,
      });
      assert.equal(createRes.status, 201);

      const detail = await ctx.api.get<{ comments: Array<{ message: string }> }>(
        `/api/tickets/${ticketId}`,
      );
      assert.equal(detail.status, 200);
      assert.ok(detail.body.comments.some((c) => c.message === 'Integration test comment'));
    });

    it('TC-COMMENT-002 — empty message returns 400', async () => {
      const ticketId = await createOpenTicket(ctx.api, ctx.users.engineerId);

      const res = await ctx.api.post(`/api/tickets/${ticketId}/comments`, {
        message: '  ',
        createdBy: ctx.users.agentId,
      });
      assert.equal(res.status, 400);
      assert.equal(getErrorCode(res.body), 'VALIDATION_ERROR');
    });

    it('TC-COMMENT-003 — comment on missing ticket returns 404', async () => {
      const res = await ctx.api.post('/api/tickets/507f1f77bcf86cd799439011/comments', {
        message: 'Orphan comment',
        createdBy: ctx.users.agentId,
      });
      assert.equal(res.status, 404);
      assert.equal(getErrorCode(res.body), 'NOT_FOUND');
    });
  });

  describe('AC-008–AC-009 — search and status filter', () => {
    it('TC-SEARCH-001 — q matches title', async () => {
      const ticketId = await createOpenTicket(ctx.api, ctx.users.engineerId, {
        title: 'UniqueAlphaKeyword ticket',
      });

      const res = await ctx.api.get<{ data: Array<{ id: string }> }>(
        '/api/tickets?q=UniqueAlphaKeyword',
      );
      assert.equal(res.status, 200);
      assert.ok(res.body.data.some((t) => t.id === ticketId));
    });

    it('TC-SEARCH-002 — q matches description', async () => {
      const ticketId = await createOpenTicket(ctx.api, ctx.users.engineerId, {
        description: 'UniqueBetaKeyword in description body',
      });

      const res = await ctx.api.get<{ data: Array<{ id: string }> }>(
        '/api/tickets?q=UniqueBetaKeyword',
      );
      assert.equal(res.status, 200);
      assert.ok(res.body.data.some((t) => t.id === ticketId));
    });

    it('TC-FILTER-001 — status filter returns only matching tickets', async () => {
      const openId = await createOpenTicket(ctx.api, ctx.users.engineerId);
      const inProgressId = await createOpenTicket(ctx.api, ctx.users.engineerId, {
        title: 'In progress ticket',
      });
      await ctx.api.patch(`/api/tickets/${inProgressId}`, { status: 'In Progress' });

      const res = await ctx.api.get<{ data: Array<{ id: string; status: string }> }>(
        '/api/tickets?status=Open',
      );
      assert.equal(res.status, 200);
      assert.ok(res.body.data.some((t) => t.id === openId));
      assert.ok(!res.body.data.some((t) => t.id === inProgressId));
      assert.ok(res.body.data.every((t) => t.status === 'Open'));
    });

    it('TC-FILTER-002 — combined q and status filter', async () => {
      const ticketId = await createOpenTicket(ctx.api, ctx.users.engineerId, {
        title: 'CombinedFilterGamma ticket',
      });

      const res = await ctx.api.get<{ data: Array<{ id: string }> }>(
        '/api/tickets?q=CombinedFilterGamma&status=Open',
      );
      assert.equal(res.status, 200);
      assert.ok(res.body.data.some((t) => t.id === ticketId));
    });

    it('TC-FILTER-003 — invalid status filter returns 400', async () => {
      const res = await ctx.api.get('/api/tickets?status=NotAStatus');
      assert.equal(res.status, 400);
      assert.equal(getErrorCode(res.body), 'VALIDATION_ERROR');
    });
  });

  describe('AC-011 — validation error envelope', () => {
    it('TC-VALIDATION-001 — 400 responses include error.code and error.message', async () => {
      const res = await ctx.api.post('/api/tickets', {
        title: '',
        description: 'x',
        createdBy: ctx.users.engineerId,
      });
      assert.equal(res.status, 400);
      const body = res.body as { error: { code: string; message: string } };
      assert.equal(typeof body.error.code, 'string');
      assert.equal(typeof body.error.message, 'string');
    });

    it('TC-VALIDATION-003 — 404 responses use consistent error envelope', async () => {
      const res = await ctx.api.get('/api/tickets/507f1f77bcf86cd799439011');
      assert.equal(res.status, 404);
      const body = res.body as { error: { code: string; message: string } };
      assert.equal(body.error.code, 'NOT_FOUND');
      assert.ok(body.error.message.length > 0);
    });
  });
});
