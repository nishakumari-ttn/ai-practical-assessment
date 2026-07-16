import dotenv from 'dotenv';

dotenv.config();

function optionalEnv(name: string, fallback: string): string {
  const value = process.env[name];
  return value === undefined || value.trim() === '' ? fallback : value;
}

/**
 * Validated environment configuration.
 * MONGODB_URI is configurable via environment variable.
 */
export const env = {
  nodeEnv: optionalEnv('NODE_ENV', 'development'),
  port: Number.parseInt(optionalEnv('PORT', '3001'), 10),
  mongodbUri: optionalEnv('MONGODB_URI', 'mongodb://localhost:27017/support-tickets'),
} as const;

if (Number.isNaN(env.port) || env.port <= 0) {
  throw new Error('PORT must be a positive integer');
}
