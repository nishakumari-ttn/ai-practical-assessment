import { NotFoundError } from '../errors/AppError.js';
import type { TicketPriority, TicketStatus } from '../models/enums.js';
import * as commentRepository from '../repositories/comment.repository.js';
import * as ticketRepository from '../repositories/ticket.repository.js';
import type { TicketDetailResponse, TicketSummaryResponse } from '../serializers/index.js';
import {
  serializeTicketDetail,
  serializeTicketSummary,
} from '../serializers/index.js';
import { parseTicketListQuery, type TicketListQuery } from '../validators/query.validator.js';
import { validateObjectIdParam } from '../validators/param.validator.js';
import {
  validateCreateTicketInput,
  validateUpdateTicketHasFields,
  validateUpdateTicketInput,
  type CreateTicketInput,
  type UpdateTicketInput,
} from '../validators/ticket.validator.js';
import { assertUserExists, resolvePriority } from './assertions.js';
import { assertValidStatusTransition } from './domainErrors.js';

export interface PaginatedTicketsResponse {
  data: TicketSummaryResponse[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

async function getTicketOrThrow(id: string) {
  validateObjectIdParam(id, 'id');
  const ticket = await ticketRepository.findTicketById(id);

  if (ticket === null) {
    throw new NotFoundError('Ticket not found');
  }

  return ticket;
}

export const ticketService = {
  async createTicket(input: CreateTicketInput): Promise<TicketSummaryResponse> {
    validateCreateTicketInput(input);

    const createdBy = input.createdBy as string;
    await assertUserExists(createdBy, 'createdBy');

    if (input.assignedTo !== undefined && input.assignedTo !== null) {
      await assertUserExists(input.assignedTo as string, 'assignedTo');
    }

    const ticket = await ticketRepository.createTicket({
      title: (input.title as string).trim(),
      description: (input.description as string).trim(),
      priority: resolvePriority(input.priority),
      status: 'Open',
      createdBy,
      assignedTo:
        input.assignedTo === undefined || input.assignedTo === null
          ? null
          : (input.assignedTo as string),
    });

    return serializeTicketSummary(ticket);
  },

  async listTickets(query: TicketListQuery): Promise<PaginatedTicketsResponse> {
    const parsed = parseTicketListQuery(query);
    const filter = {
      statuses: parsed.statuses,
      search: parsed.search,
    };

    const [tickets, total] = await Promise.all([
      ticketRepository.findTicketsWithFilters(filter, {
        skip: parsed.skip,
        limit: parsed.limit,
      }),
      ticketRepository.countTicketsWithFilters(filter),
    ]);

    return {
      data: tickets.map(serializeTicketSummary),
      pagination: {
        page: parsed.page,
        limit: parsed.limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / parsed.limit),
      },
    };
  },

  async getTicketById(id: string): Promise<TicketDetailResponse> {
    validateObjectIdParam(id, 'id');

    const ticket = await ticketRepository.findTicketByIdPopulated(id);

    if (ticket === null) {
      throw new NotFoundError('Ticket not found');
    }

    const comments = await commentRepository.findCommentsByTicketId(id);
    return serializeTicketDetail(ticket, comments);
  },

  async updateTicket(id: string, input: UpdateTicketInput): Promise<TicketSummaryResponse> {
    validateUpdateTicketHasFields(input);
    validateUpdateTicketInput(input);

    const currentTicket = await getTicketOrThrow(id);

    const patch: ticketRepository.UpdateTicketData = {};

    if (input.title !== undefined) {
      patch.title = (input.title as string).trim();
    }

    if (input.description !== undefined) {
      patch.description = (input.description as string).trim();
    }

    if (input.priority !== undefined) {
      patch.priority = input.priority as TicketPriority;
    }

    if (input.assignedTo !== undefined) {
      if (input.assignedTo === null) {
        patch.assignedTo = null;
      } else {
        await assertUserExists(input.assignedTo as string, 'assignedTo');
        patch.assignedTo = input.assignedTo as string;
      }
    }

    if (input.status !== undefined) {
      const requestedStatus = input.status as TicketStatus;
      assertValidStatusTransition(currentTicket.status, requestedStatus);
      patch.status = requestedStatus;
    }

    const updated = await ticketRepository.updateTicketById(id, patch);

    if (updated === null) {
      throw new NotFoundError('Ticket not found');
    }

    return serializeTicketSummary(updated);
  },
};
