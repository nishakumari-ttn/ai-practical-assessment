import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ValidationError } from '../errors/AppError.js';
import { parseTicketListQuery } from './query.validator.js';

describe('§2.7 AC-009 — query.validator', () => {
  it('TC-FILTER-003 — rejects invalid status filter', () => {
    assert.throws(
      () => parseTicketListQuery({ status: 'NotAStatus' }),
      (error: unknown) => error instanceof ValidationError,
    );
  });

  it('parses valid status and pagination defaults', () => {
    const parsed = parseTicketListQuery({ status: 'Open' });
    assert.deepEqual(parsed.statuses, ['Open']);
    assert.equal(parsed.page, 1);
    assert.equal(parsed.limit, 50);
  });

  it('rejects limit above maximum', () => {
    assert.throws(
      () => parseTicketListQuery({ limit: '200' }),
      (error: unknown) => error instanceof ValidationError,
    );
  });
});
