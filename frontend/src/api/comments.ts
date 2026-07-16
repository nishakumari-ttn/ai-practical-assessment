import { apiRequest } from './client.js';
import type { CommentResponse, CreateCommentRequest } from './types.js';

export const commentsApi = {
  create(ticketId: string, payload: CreateCommentRequest): Promise<CommentResponse> {
    return apiRequest<CommentResponse>(`/tickets/${ticketId}/comments`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
