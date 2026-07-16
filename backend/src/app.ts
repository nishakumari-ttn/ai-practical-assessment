import cors from 'cors';
import express, { type Express } from 'express';
import { apiRouter, API_PREFIX } from './routes/index.js';
import { errorHandler, jsonSyntaxErrorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFoundHandler.js';

const corsOptions: cors.CorsOptions = {
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type'],
};

/**
 * Creates and configures the Express application.
 * Exported for integration testing (TASK-008).
 */
export function createApp(): Express {
  const app = express();

  app.use(cors(corsOptions));
  app.options(/.*/, cors(corsOptions));
  app.use(express.json());  app.use(jsonSyntaxErrorHandler);

  app.use(API_PREFIX, apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
