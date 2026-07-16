import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { createApp } from '../../app.js';
import { ApiClient } from './httpClient.js';
import { connectTestDatabase, clearTicketsAndComments, disconnectTestDatabase } from './testDb.js';
import { seedTestUsers, type SeedUsers } from './fixtures.js';

export interface IntegrationContext {
  api: ApiClient;
  users: SeedUsers;
  server: Server;
}

export async function setupIntegrationContext(): Promise<IntegrationContext> {
  await connectTestDatabase();
  const users = await seedTestUsers();

  const app = createApp();
  const server = app.listen(0);
  const address = server.address() as AddressInfo;
  const api = new ApiClient(`http://127.0.0.1:${address.port}`);

  return { api, users, server };
}

export async function teardownIntegrationContext(ctx: IntegrationContext): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    ctx.server.close((error) => (error ? reject(error) : resolve()));
  });
  await disconnectTestDatabase();
}

export async function resetTicketData(): Promise<void> {
  await clearTicketsAndComments();
}
