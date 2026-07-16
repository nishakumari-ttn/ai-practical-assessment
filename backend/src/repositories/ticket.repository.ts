import type { FilterQuery } from 'mongoose';
import { Ticket, type ITicket } from '../models/Ticket.js';
import type { TicketPriority, TicketStatus } from '../models/enums.js';
import type { TicketDocument } from '../serializers/ticket.serializer.js';
import { escapeRegex } from '../utils/escapeRegex.js';
import { isValidObjectId } from '../utils/objectId.js';

const POPULATE_PATHS = ['createdBy', 'assignedTo'];

export interface TicketListFilter {
  statuses?: TicketStatus[];
  search?: string;
}

export interface TicketListOptions {
  skip: number;
  limit: number;
}

export interface CreateTicketData {
  title: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  createdBy: string;
  assignedTo: string | null;
}

export interface UpdateTicketData {
  title?: string;
  description?: string;
  priority?: TicketPriority;
  status?: TicketStatus;
  assignedTo?: string | null;
}

function buildFilter(filter: TicketListFilter): FilterQuery<ITicket> {
  const query: FilterQuery<ITicket> = {};

  if (filter.statuses !== undefined && filter.statuses.length > 0) {
    query.status = { $in: filter.statuses };
  }

  if (filter.search !== undefined) {
    const pattern = escapeRegex(filter.search);
    query.$or = [
      { title: { $regex: pattern, $options: 'i' } },
      { description: { $regex: pattern, $options: 'i' } },
    ];
  }

  return query;
}

export async function findTicketById(id: string): Promise<ITicket | null> {
  if (!isValidObjectId(id)) {
    return null;
  }

  return Ticket.findById(id).lean();
}

export async function findTicketByIdPopulated(id: string): Promise<TicketDocument | null> {
  if (!isValidObjectId(id)) {
    return null;
  }

  const ticket = await Ticket.findById(id).populate(POPULATE_PATHS).lean();
  return ticket as TicketDocument | null;
}

export async function createTicket(data: CreateTicketData): Promise<TicketDocument> {
  const ticket = await Ticket.create(data);
  const populated = await Ticket.findById(ticket._id).populate(POPULATE_PATHS).lean();
  return populated as TicketDocument;
}

export async function findTicketsWithFilters(
  filter: TicketListFilter,
  options: TicketListOptions,
): Promise<TicketDocument[]> {
  const query = buildFilter(filter);
  const tickets = await Ticket.find(query)
    .populate(POPULATE_PATHS)
    .sort({ updatedAt: -1 })
    .skip(options.skip)
    .limit(options.limit)
    .lean();

  return tickets as TicketDocument[];
}

export async function countTicketsWithFilters(filter: TicketListFilter): Promise<number> {
  return Ticket.countDocuments(buildFilter(filter));
}

export async function updateTicketById(
  id: string,
  patch: UpdateTicketData,
): Promise<TicketDocument | null> {
  if (!isValidObjectId(id)) {
    return null;
  }

  const ticket = await Ticket.findOneAndUpdate({ _id: id }, { $set: patch }, {
    new: true,
    runValidators: true,
  })
    .populate(POPULATE_PATHS)
    .lean();

  return ticket as TicketDocument | null;
}
