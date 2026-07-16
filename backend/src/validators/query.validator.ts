import type { TicketStatus } from '../models/enums.js';
import { TICKET_STATUSES } from '../models/enums.js';
import { collectValidationErrors, isValidEnum, throwIfValidationErrors } from './common.js';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;

export interface TicketListQuery {
  status?: unknown;
  q?: unknown;
  page?: unknown;
  limit?: unknown;
}

export interface ParsedTicketListQuery {
  statuses?: TicketStatus[];
  search?: string;
  page: number;
  limit: number;
  skip: number;
}

function expandStatusValues(status: unknown): unknown[] {
  if (status === undefined) {
    return [];
  }

  const raw = Array.isArray(status) ? status : [status];
  return raw.flatMap((value) =>
    typeof value === 'string' ? value.split(',').map((part) => part.trim()) : [value],
  );
}

function parsePositiveInteger(value: unknown, field: string, fallback: number, max?: number): number {
  if (value === undefined) {
    return fallback;
  }

  const parsed = typeof value === 'string' && value.trim() !== '' ? Number(value) : Number.NaN;

  if (!Number.isInteger(parsed) || parsed < 1) {
    throwIfValidationErrors([{ field, message: `${field} must be a positive integer` }]);
  }

  if (max !== undefined && parsed > max) {
    throwIfValidationErrors([{ field, message: `${field} must not exceed ${max}` }]);
  }

  return parsed;
}

/** Validates and parses GET /tickets query params. */
export function parseTicketListQuery(query: TicketListQuery): ParsedTicketListQuery {
  const statusValues = expandStatusValues(query.status);
  const details = collectValidationErrors(
    statusValues.map((value) =>
      isValidEnum(value, TICKET_STATUSES)
        ? null
        : {
            field: 'status',
            message: `Must be one of: ${TICKET_STATUSES.join(', ')}`,
          },
    ),
  );

  throwIfValidationErrors(details);

  const page = parsePositiveInteger(query.page, 'page', DEFAULT_PAGE);
  const limit = parsePositiveInteger(query.limit, 'limit', DEFAULT_LIMIT, MAX_LIMIT);

  let search: string | undefined;
  if (query.q !== undefined) {
    if (typeof query.q !== 'string') {
      throwIfValidationErrors([{ field: 'q', message: 'q must be a string' }]);
    } else {
      const trimmed = query.q.trim();
      if (trimmed.length > 0) {
        search = trimmed;
      }
    }
  }

  const statuses =
    statusValues.length > 0 ? (statusValues as TicketStatus[]) : undefined;

  return {
    statuses,
    search,
    page,
    limit,
    skip: (page - 1) * limit,
  };
}
