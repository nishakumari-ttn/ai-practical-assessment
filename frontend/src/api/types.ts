export type TicketStatus = 'Open' | 'In Progress' | 'Resolved' | 'Closed' | 'Cancelled';
export type TicketPriority = 'Low' | 'Medium' | 'High';
export type UserRole = 'Admin' | 'Support Engineer' | 'Agent';

export interface UserSummary {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface TicketSummary {
  id: string;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  assignedTo: UserSummary | null;
  createdBy: UserSummary;
  createdAt: string;
  updatedAt: string;
}

export interface CommentResponse {
  id: string;
  ticketId: string;
  message: string;
  createdBy: UserSummary;
  createdAt: string;
}

export interface TicketDetail extends TicketSummary {
  description: string;
  comments: CommentResponse[];
}

export interface PaginatedTickets {
  data: TicketSummary[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ErrorDetail {
  field: string;
  message: string;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: ErrorDetail[];
  };
}

export interface CreateTicketRequest {
  title: string;
  description: string;
  createdBy: string;
  priority?: TicketPriority;
  assignedTo?: string | null;
}

export interface UpdateTicketRequest {
  title?: string;
  description?: string;
  priority?: TicketPriority;
  status?: TicketStatus;
  assignedTo?: string | null;
}

export interface CreateCommentRequest {
  message: string;
  createdBy: string;
}

export interface TicketListParams {
  q?: string;
  status?: TicketStatus[];
  page?: number;
  limit?: number;
}
