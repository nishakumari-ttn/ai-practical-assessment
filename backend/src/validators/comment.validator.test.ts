import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ValidationError } from '../errors/AppError.js';
import { validateCreateCommentInput } from './comment.validator.js';

describe('§3.1 AC-007 — comment.validator', () => {
  it('TC-COMMENT-002 — rejects empty message', () => {
    assert.throws(
      () =>
        validateCreateCommentInput({
          message: '  ',
          createdBy: '507f1f77bcf86cd799439011',
        }),
      (error: unknown) => error instanceof ValidationError,
    );
  });

  it('rejects missing createdBy', () => {
    assert.throws(
      () => validateCreateCommentInput({ message: 'Hello' }),
      (error: unknown) => error instanceof ValidationError,
    );
  });
});
