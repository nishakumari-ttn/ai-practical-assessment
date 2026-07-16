import mongoose from 'mongoose';
import { Comment } from '../../models/Comment.js';
import { Ticket } from '../../models/Ticket.js';
import { User } from '../../models/User.js';
import { connectDatabase, disconnectDatabase } from '../../config/database.js';

export async function connectTestDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 0) {
    await connectDatabase(process.env.MONGODB_URI);
  }
}

export async function disconnectTestDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await disconnectDatabase();
  }
}

export async function clearTicketsAndComments(): Promise<void> {
  await Comment.deleteMany({});
  await Ticket.deleteMany({});
}

export async function clearAllCollections(): Promise<void> {
  await Comment.deleteMany({});
  await Ticket.deleteMany({});
  await User.deleteMany({});
}

export function getTestMongoUri(): string {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set for integration tests');
  }
  return uri;
}
