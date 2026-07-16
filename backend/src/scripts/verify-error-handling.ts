/**
 * Verifies TASK-004 error handling primitives (run: npm run verify:errors -w backend)
 */
import {
  InvalidTransitionError,
  NotFoundError,
  ValidationError,
} from '../errors/AppError.js';
import { formatErrorResponse, normalizeError } from '../utils/errorResponse.js';
import { HTTP_STATUS } from '../constants/httpStatus.js';

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

function runChecks(): void {
  const validation = new ValidationError('Request validation failed', [
    { field: 'title', message: 'Title is required and cannot be empty' },
  ]);
  const validationBody = formatErrorResponse(validation);
  assert(validationBody.error.code === 'VALIDATION_ERROR', 'validation code');
  assert(validationBody.error.details?.length === 1, 'validation details');

  const transition = new InvalidTransitionError('Invalid status transition from Open to Closed');
  const transitionBody = formatErrorResponse(transition);
  assert(transitionBody.error.code === 'INVALID_TRANSITION', 'transition code');
  assert(transition.statusCode === HTTP_STATUS.BAD_REQUEST, 'transition status 400');

  const notFound = new NotFoundError('Ticket not found');
  const notFoundBody = formatErrorResponse(notFound);
  assert(notFoundBody.error.code === 'NOT_FOUND', 'not found code');
  assert(notFound.statusCode === HTTP_STATUS.NOT_FOUND, 'not found status 404');

  const internal = normalizeError(new Error('boom'));
  assert(internal.statusCode === HTTP_STATUS.INTERNAL_SERVER_ERROR, 'internal status 500');
  assert(internal.code === 'INTERNAL_ERROR', 'internal code');

  const jsonError = normalizeError(
    Object.assign(new SyntaxError('Unexpected token'), { body: true }),
  );
  assert(jsonError.code === 'BAD_REQUEST', 'json syntax code');

  console.log('All TASK-004 error handling checks passed.');
}

runChecks();
