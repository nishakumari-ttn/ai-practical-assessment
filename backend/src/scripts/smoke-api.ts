/**
 * TASK-006 API smoke test — exercises all ticket/comment endpoints against a live app instance.
 * Requires MongoDB (MONGODB_URI) and seeded users.
 *
 * Usage: npm run smoke:api -w backend
 */
import type { AddressInfo } from 'node:net';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { createApp } from '../app.js';
import { User } from '../models/User.js';
import { Ticket } from '../models/Ticket.js';
import { Comment } from '../models/Comment.js';

const API_PREFIX = '/api';

interface JsonObject {
  [key: string]: unknown;
}

function assertCondition(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

async function request(
  baseUrl: string,
  method: string,
  path: string,
  body?: JsonObject,
): Promise<{ status: number; body: unknown }> {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });

  let parsed: unknown = null;
  const text = await response.text();

  if (text.length > 0) {
    parsed = JSON.parse(text) as unknown;
  }

  return { status: response.status, body: parsed };
}

function getErrorCode(body: unknown): string | undefined {
  if (typeof body === 'object' && body !== null && 'error' in body) {
    const error = (body as { error?: { code?: string } }).error;
    return error?.code;
  }

  return undefined;
}

async function main(): Promise<void> {
  await connectDatabase();

  const engineer = await User.findOne({ email: 'engineer@support.local' }).lean();
  const agent = await User.findOne({ email: 'agent@support.local' }).lean();

  assertCondition(engineer !== null, 'Seed user engineer@support.local not found — run npm run seed -w backend');
  assertCondition(agent !== null, 'Seed user agent@support.local not found — run npm run seed -w backend');

  const createdBy = engineer._id.toString();
  const assigneeId = agent._id.toString();

  const app = createApp();
  const server = app.listen(0);
  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}${API_PREFIX}`;

  let ticketId = '';
  let passed = 0;

  try {
    console.log('Smoke test base URL:', baseUrl);

    // POST /tickets — create
    const createRes = await request(baseUrl, 'POST', '/tickets', {
      title: 'Smoke test ticket',
      description: 'Created by smoke-api script for TASK-006',
      createdBy,
      priority: 'High',
      assignedTo: assigneeId,
    });
    assertCondition(createRes.status === 201, `POST /tickets expected 201, got ${createRes.status}`);
    const created = createRes.body as JsonObject;
    assertCondition(created.status === 'Open', 'New ticket must have status Open');
    assertCondition(created.priority === 'High', 'Priority should be High');
    assertCondition(typeof created.id === 'string', 'Created ticket must include id');
    ticketId = created.id as string;
    console.log('✔ POST /tickets — create ticket');
    passed += 1;

    const usersRes = await request(baseUrl, 'GET', '/users');
    assertCondition(usersRes.status === 200, `GET /users expected 200, got ${usersRes.status}`);
    assertCondition(Array.isArray(usersRes.body) && usersRes.body.length >= 3, 'Users list must include seeded users');
    console.log('✔ GET /users — seeded users for dropdowns');
    passed += 1;

    // POST /tickets — reject status on create
    const rejectStatusRes = await request(baseUrl, 'POST', '/tickets', {
      title: 'Bad',
      description: 'Bad',
      createdBy,
      status: 'Closed',
    });
    assertCondition(rejectStatusRes.status === 400, 'POST with status must return 400');
    console.log('✔ POST /tickets — rejects status on create');
    passed += 1;

    // GET /tickets — list
    const listRes = await request(baseUrl, 'GET', '/tickets');
    assertCondition(listRes.status === 200, `GET /tickets expected 200, got ${listRes.status}`);
    const listBody = listRes.body as { data?: unknown[] };
    assertCondition(Array.isArray(listBody.data) && listBody.data.length > 0, 'List must return data array');
    console.log('✔ GET /tickets — list tickets');
    passed += 1;

    // GET /tickets — status filter
    const filterRes = await request(baseUrl, 'GET', '/tickets?status=Open');
    assertCondition(filterRes.status === 200, 'Status filter must return 200');
    const filterBody = filterRes.body as { data?: Array<{ status?: string }> };
    assertCondition(
      (filterBody.data ?? []).every((item) => item.status === 'Open'),
      'Status filter must return only Open tickets',
    );
    console.log('✔ GET /tickets — status filter');
    passed += 1;

    // GET /tickets — invalid status filter
    const badFilterRes = await request(baseUrl, 'GET', '/tickets?status=Invalid');
    assertCondition(badFilterRes.status === 400, 'Invalid status filter must return 400');
    console.log('✔ GET /tickets — rejects invalid status filter');
    passed += 1;

    // GET /tickets — keyword search
    const searchRes = await request(baseUrl, 'GET', '/tickets?q=Smoke');
    assertCondition(searchRes.status === 200, 'Search must return 200');
    const searchBody = searchRes.body as { data?: Array<{ id?: string }> };
    assertCondition(
      (searchBody.data ?? []).some((item) => item.id === ticketId),
      'Search must find ticket by title keyword',
    );
    console.log('✔ GET /tickets — keyword search');
    passed += 1;

    // GET /tickets/:id — detail
    const detailRes = await request(baseUrl, 'GET', `/tickets/${ticketId}`);
    assertCondition(detailRes.status === 200, `GET /tickets/:id expected 200, got ${detailRes.status}`);
    const detail = detailRes.body as JsonObject;
    assertCondition(Array.isArray(detail.comments), 'Detail must include comments array');
    console.log('✔ GET /tickets/:id — ticket detail');
    passed += 1;

    // PATCH /tickets/:id — field update
    const updateRes = await request(baseUrl, 'PATCH', `/tickets/${ticketId}`, {
      title: 'Smoke test ticket updated',
    });
    assertCondition(updateRes.status === 200, `PATCH field update expected 200, got ${updateRes.status}`);
    assertCondition(
      (updateRes.body as JsonObject).title === 'Smoke test ticket updated',
      'Title must be updated',
    );
    console.log('✔ PATCH /tickets/:id — field update');
    passed += 1;

    // PATCH — valid transition Open → In Progress
    const validTransRes = await request(baseUrl, 'PATCH', `/tickets/${ticketId}`, {
      status: 'In Progress',
    });
    assertCondition(validTransRes.status === 200, 'Valid transition must return 200');
    assertCondition(
      (validTransRes.body as JsonObject).status === 'In Progress',
      'Status must be In Progress after valid transition',
    );
    console.log('✔ PATCH /tickets/:id — valid transition Open → In Progress');
    passed += 1;

    // PATCH — invalid transition In Progress → Closed
    const beforeInvalid = await Ticket.findById(ticketId).lean();
    assertCondition(beforeInvalid !== null, 'Ticket must exist before invalid transition test');

    const invalidTransRes = await request(baseUrl, 'PATCH', `/tickets/${ticketId}`, {
      title: 'Should not persist',
      status: 'Closed',
    });
    assertCondition(invalidTransRes.status === 400, 'Invalid transition must return 400');
    assertCondition(
      getErrorCode(invalidTransRes.body) === 'INVALID_TRANSITION',
      'Invalid transition must return INVALID_TRANSITION error code',
    );

    const afterInvalid = await Ticket.findById(ticketId).lean();
    assertCondition(afterInvalid !== null, 'Ticket must still exist after invalid transition');
    assertCondition(
      afterInvalid.status === 'In Progress',
      'Status must remain unchanged after invalid transition',
    );
    assertCondition(
      afterInvalid.title !== 'Should not persist',
      'Co-submitted fields must not persist when transition fails',
    );
    console.log('✔ PATCH /tickets/:id — invalid transition rejected, status unchanged');
    passed += 1;

    // POST /tickets/:id/comments — create comment
    const commentRes = await request(baseUrl, 'POST', `/tickets/${ticketId}/comments`, {
      message: 'Smoke test comment',
      createdBy: assigneeId,
    });
    assertCondition(commentRes.status === 201, `POST comment expected 201, got ${commentRes.status}`);
    console.log('✔ POST /tickets/:id/comments — create comment');
    passed += 1;

    // GET detail — comment appears
    const detailWithComment = await request(baseUrl, 'GET', `/tickets/${ticketId}`);
    const comments = (detailWithComment.body as { comments?: unknown[] }).comments ?? [];
    assertCondition(comments.length >= 1, 'Detail must include created comment');
    console.log('✔ GET /tickets/:id — comment visible on detail');
    passed += 1;

    // 404 — unknown ticket
    const notFoundRes = await request(
      baseUrl,
      'GET',
      '/tickets/507f1f77bcf86cd799439011',
    );
    assertCondition(notFoundRes.status === 404, 'Unknown ticket must return 404');
    console.log('✔ GET /tickets/:id — 404 for unknown ticket');
    passed += 1;

    console.log(`\nSmoke test passed (${passed} checks).`);
  } finally {
    if (ticketId) {
      await Comment.deleteMany({ ticketId });
      await Ticket.deleteOne({ _id: ticketId });
    }

    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    await disconnectDatabase();
  }
}

void main().catch((error: unknown) => {
  console.error('Smoke test failed:', error);
  void disconnectDatabase().finally(() => process.exit(1));
});
