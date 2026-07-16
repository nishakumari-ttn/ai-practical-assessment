import type { Types } from 'mongoose';
import type { TicketPriority, TicketStatus } from '../models/enums.js';
import { serializeComment, type CommentDocument, type CommentResponse } from './comment.serializer.js';
import { isPopulatedUser, serializeUser, type UserSummary } from './user.serializer.js';

export interface TicketSummaryResponse {
  id: string;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  assignedTo: UserSummary | null;
  createdBy: UserSummary;
  createdAt: string;
  updatedAt: string;
}

export interface TicketDetailResponse extends TicketSummaryResponse {
  description: string;
  comments: CommentResponse[];
}

export interface TicketDocument {
  _id: Types.ObjectId;
  title: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  assignedTo: unknown;
  createdBy: unknown;
  createdAt: Date;
  updatedAt: Date;
}

function serializeAssignedTo(assignedTo: unknown): UserSummary | null {
  if (assignedTo === null || assignedTo === undefined) {
    return null;
  }

  if (!isPopulatedUser(assignedTo)) {
    throw new Error('Ticket assignedTo must be populated or null before serialization');
  }

  return serializeUser(assignedTo);
}

function serializeTicketBase(ticket: TicketDocument): TicketSummaryResponse {
  if (!isPopulatedUser(ticket.createdBy)) {
    throw new Error('Ticket createdBy must be populated before serialization');
  }

  return {
    id: ticket._id.toString(),
    title: ticket.title,
    status: ticket.status,
    priority: ticket.priority,
    assignedTo: serializeAssignedTo(ticket.assignedTo),
    createdBy: serializeUser(ticket.createdBy),
    createdAt: ticket.createdAt.toISOString(),
    updatedAt: ticket.updatedAt.toISOString(),
  };
}

export function serializeTicketSummary(ticket: TicketDocument): TicketSummaryResponse {
  return serializeTicketBase(ticket);
}

export function serializeTicketDetail(
  ticket: TicketDocument,
  comments: CommentDocument[],
): TicketDetailResponse {
  return {
    ...serializeTicketBase(ticket),
    description: ticket.description,
    comments: comments.map(serializeComment),
  };
}
