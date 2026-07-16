import type { Types } from 'mongoose';
import { isPopulatedUser, serializeUser, type UserSummary } from './user.serializer.js';

export interface CommentResponse {
  id: string;
  ticketId: string;
  message: string;
  createdBy: UserSummary;
  createdAt: string;
}

export interface CommentDocument {
  _id: Types.ObjectId;
  ticketId: Types.ObjectId;
  message: string;
  createdBy: unknown;
  createdAt: Date;
}

export function serializeComment(comment: CommentDocument): CommentResponse {
  if (!isPopulatedUser(comment.createdBy)) {
    throw new Error('Comment createdBy must be populated before serialization');
  }

  return {
    id: comment._id.toString(),
    ticketId: comment.ticketId.toString(),
    message: comment.message,
    createdBy: serializeUser(comment.createdBy),
    createdAt: comment.createdAt.toISOString(),
  };
}
