/**
 * Loaded via `node --import` before integration tests.
 * Forces an isolated MongoDB database for TASK-008 integration tests.
 */
import dotenv from 'dotenv';

dotenv.config();

const testUri =
  process.env.TEST_MONGODB_URI?.trim() ||
  'mongodb://localhost:27017/support-tickets-test';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = testUri;
