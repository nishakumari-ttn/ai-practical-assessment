import { collectValidationErrors, isNonEmptyString, throwIfValidationErrors } from './common.js';

export interface CreateCommentInput {
  message?: unknown;
  createdBy?: unknown;
}

/** Validates comment creation payload — used by TASK-006. */
export function validateCreateCommentInput(input: CreateCommentInput): void {
  const details = collectValidationErrors([
    isNonEmptyString(input.message)
      ? null
      : { field: 'message', message: 'Message is required and cannot be empty' },
    typeof input.createdBy === 'string'
      ? null
      : { field: 'createdBy', message: 'createdBy is required' },
  ]);

  throwIfValidationErrors(details);
}
