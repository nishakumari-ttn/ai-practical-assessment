import { apiRequest } from './client.js';
import type { UserSummary } from './types.js';

export const usersApi = {
  list(): Promise<UserSummary[]> {
    return apiRequest<UserSummary[]>('/users');
  },
};
