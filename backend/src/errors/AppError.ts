import { HTTP_STATUS } from '../constants/httpStatus.js';
import type { ErrorDetail } from './types.js';

export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details?: ErrorDetail[];

  constructor(statusCode: number, code: string, message: string, details?: ErrorDetail[]) {
    super(message);
    this.name = new.target.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Request validation failed', details?: ErrorDetail[]) {
    super(
      HTTP_STATUS.BAD_REQUEST,
      'VALIDATION_ERROR',
      message,
      details?.length ? details : undefined,
    );
  }
}

export class BadRequestError extends AppError {
  constructor(message = 'Bad request', details?: ErrorDetail[]) {
    super(HTTP_STATUS.BAD_REQUEST, 'BAD_REQUEST', message, details?.length ? details : undefined);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(HTTP_STATUS.NOT_FOUND, 'NOT_FOUND', message);
  }
}

export class InvalidTransitionError extends AppError {
  constructor(message: string, details?: ErrorDetail[]) {
    super(
      HTTP_STATUS.BAD_REQUEST,
      'INVALID_TRANSITION',
      message,
      details?.length ? details : undefined,
    );
  }
}

export class InvalidUserReferenceError extends AppError {
  constructor(field: string, message = 'User does not exist') {
    super(HTTP_STATUS.BAD_REQUEST, 'INVALID_USER_REFERENCE', 'Invalid user reference', [
      { field, message },
    ]);
  }
}

export class InvalidTicketReferenceError extends AppError {
  constructor(field: string, message = 'Invalid ticket reference') {
    super(HTTP_STATUS.BAD_REQUEST, 'INVALID_TICKET_REFERENCE', message, [{ field, message }]);
  }
}

export class DatabaseError extends AppError {
  constructor(message = 'Database error occurred', isClientError = false) {
    super(
      isClientError ? HTTP_STATUS.BAD_REQUEST : HTTP_STATUS.INTERNAL_SERVER_ERROR,
      'DATABASE_ERROR',
      message,
    );
  }
}

export class InternalError extends AppError {
  constructor(message = 'An unexpected error occurred') {
    super(HTTP_STATUS.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', message);
  }
}
