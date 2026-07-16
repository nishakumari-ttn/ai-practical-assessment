import * as commentRepository from '../repositories/comment.repository.js';
import type { CommentResponse } from '../serializers/index.js';
import { serializeComment } from '../serializers/index.js';
import { assertValidObjectId } from '../validators/common.js';
import {
  validateCreateCommentInput,
  type CreateCommentInput,
} from '../validators/comment.validator.js';
import { validateObjectIdParam } from '../validators/param.validator.js';
import { assertTicketExists, assertUserExists } from './assertions.js';

export const commentService = {
  async createComment(ticketId: string, input: CreateCommentInput): Promise<CommentResponse> {
    validateObjectIdParam(ticketId, 'ticketId');
    validateCreateCommentInput(input);

    await assertTicketExists(ticketId, 'ticketId');

    const createdBy = input.createdBy as string;
    assertValidObjectId(createdBy, 'createdBy');
    await assertUserExists(createdBy, 'createdBy');

    const comment = await commentRepository.createComment({
      ticketId,
      message: (input.message as string).trim(),
      createdBy,
    });

    return serializeComment(comment);
  },
};
