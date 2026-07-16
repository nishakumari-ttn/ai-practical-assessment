import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env } from './config/env.js';

async function startServer(): Promise<void> {
  await connectDatabase();

  const app = createApp();

  const server = app.listen(env.port, () => {
    console.log(`Backend listening on http://localhost:${env.port}`);
    console.log(`Environment: ${env.nodeEnv}`);
    console.log('API available at /api');
  });

  const shutdown = async (signal: string): Promise<void> => {
    console.log(`Received ${signal}, shutting down...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => {
    void shutdown('SIGINT');
  });
  process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
  });
}

/**
 * TASK-003 entry point: bootstrap DB connection and HTTP server.
 * Feature implementation is added in TASK-006.
 */
startServer().catch(async (error: unknown) => {
  console.error('Failed to start server:', error);
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});

export { createApp };
