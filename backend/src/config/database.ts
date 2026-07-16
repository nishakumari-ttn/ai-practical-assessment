import mongoose from 'mongoose';
import { env } from './env.js';

/** Registers Mongoose models and ensures indexes are declared. */
import '../models/index.js';

export async function connectDatabase(uri?: string): Promise<void> {
  await mongoose.connect(uri ?? env.mongodbUri);
  if (process.env.NODE_ENV !== 'test') {
    console.log('Connected to MongoDB');
  }
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (process.env.NODE_ENV !== 'test') {
    console.log('Disconnected from MongoDB');
  }
}
