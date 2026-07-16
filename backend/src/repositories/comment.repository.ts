import { Comment } from '../models/Comment.js';
import type { CommentDocument } from '../serializers/comment.serializer.js';
import { isValidObjectId } from '../utils/objectId.js';

export interface CreateCommentData {
  ticketId: string;
  message: string;
  createdBy: string;
}

const POPULATE_PATHS = ['createdBy'];

export async function findCommentsByTicketId(ticketId: string): Promise<CommentDocument[]> {
  if (!isValidObjectId(ticketId)) {
    return [];
  }

  const comments = await Comment.find({ ticketId })
    .populate(POPULATE_PATHS)
    .sort({ createdAt: 1 })
    .lean();

  return comments as CommentDocument[];
}

export async function createComment(data: CreateCommentData): Promise<CommentDocument> {
  const comment = await Comment.create(data);
  const populated = await Comment.findById(comment._id).populate(POPULATE_PATHS).lean();
  return populated as CommentDocument;
}
