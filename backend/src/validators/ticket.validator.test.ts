import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ValidationError } from '../errors/AppError.js';
import {
  validateCreateTicketInput,
  validateUpdateTicketHasFields,
  validateUpdateTicketInput,
} from './ticket.validator.js';

describe('§3.1 AC-001 — ticket.validator create', () => {
  it('TC-CREATE-002 — rejects empty title', () => {
    assert.throws(
      () =>
        validateCreateTicketInput({
          title: '  ',
          description: 'Valid',
          createdBy: '507f1f77bcf86cd799439011',
        }),
      (error: unknown) => error instanceof ValidationError,
    );
  });

  it('rejects missing description', () => {
    assert.throws(
      () =>
        validateCreateTicketInput({
          title: 'Valid',
          createdBy: '507f1f77bcf86cd799439011',
        }),
      (error: unknown) => error instanceof ValidationError,
    );
  });

  it('rejects status on create', () => {
    assert.throws(
      () =>
        validateCreateTicketInput({
          title: 'Valid',
          description: 'Valid',
          createdBy: '507f1f77bcf86cd799439011',
          status: 'Closed',
        }),
      (error: unknown) => error instanceof ValidationError,
    );
  });
});

describe('§3.1 AC-004 — ticket.validator update', () => {
  it('TC-UPDATE-002 — rejects empty title on update', () => {
    assert.throws(
      () => validateUpdateTicketInput({ title: '   ' }),
      (error: unknown) => error instanceof ValidationError,
    );
  });

  it('rejects invalid status enum', () => {
    assert.throws(
      () => validateUpdateTicketInput({ status: 'Reopened' }),
      (error: unknown) => error instanceof ValidationError,
    );
  });

  it('requires at least one field on PATCH', () => {
    assert.throws(
      () => validateUpdateTicketHasFields({}),
      (error: unknown) => error instanceof ValidationError,
    );
  });
});
