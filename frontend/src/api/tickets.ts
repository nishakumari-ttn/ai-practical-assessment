import { apiRequest } from './client.js';
import type {
  CreateTicketRequest,
  PaginatedTickets,
  TicketDetail,
  TicketListParams,
  TicketSummary,
  UpdateTicketRequest,
} from './types.js';

function buildQuery(params: TicketListParams): string {
  const search = new URLSearchParams();

  if (params.q) {
    search.set('q', params.q);
  }

  if (params.status) {
    for (const value of params.status) {
      search.append('status', value);
    }
  }

  if (params.page !== undefined) {
    search.set('page', String(params.page));
  }

  if (params.limit !== undefined) {
    search.set('limit', String(params.limit));
  }

  const query = search.toString();
  return query ? `?${query}` : '';
}

export const ticketsApi = {
  list(params: TicketListParams = {}): Promise<PaginatedTickets> {
    return apiRequest<PaginatedTickets>(`/tickets${buildQuery(params)}`);
  },

  getById(id: string): Promise<TicketDetail> {
    return apiRequest<TicketDetail>(`/tickets/${id}`);
  },

  create(payload: CreateTicketRequest): Promise<TicketSummary> {
    return apiRequest<TicketSummary>('/tickets', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: UpdateTicketRequest): Promise<TicketSummary> {
    return apiRequest<TicketSummary>(`/tickets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
};
