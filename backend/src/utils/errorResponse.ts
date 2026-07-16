import { AppError, InternalError } from '../errors/AppError.js';
import type { ErrorResponseBody } from '../errors/types.js';
import { ERROR_CODES } from '../constants/errorCodes.js';
import { HTTP_STATUS } from '../constants/httpStatus.js';

export function formatErrorResponse(error: AppError): ErrorResponseBody {
  const body: ErrorResponseBody = {
    error: {
      code: error.code,
      message: error.message,
    },
  };

  if (error.details !== undefined && error.details.length > 0) {
    body.error.details = error.details;
  }

  return body;
}

function isMongoCastError(err: unknown): err is Error & { name: 'CastError'; path?: string } {
  return err instanceof Error && err.name === 'CastError';
}

function isMongoDuplicateKeyError(err: unknown): err is Error & { code: number } {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code: number }).code === 11000
  );
}

function isJsonSyntaxError(err: unknown): err is SyntaxError & { body?: unknown } {
  return err instanceof SyntaxError && 'body' in err;
}

/**
 * Maps unknown thrown values to AppError for consistent HTTP responses.
 */
export function normalizeError(err: unknown): AppError {
  if (err instanceof AppError) {
    return err;
  }

  if (isJsonSyntaxError(err)) {
    return new AppError(HTTP_STATUS.BAD_REQUEST, ERROR_CODES.BAD_REQUEST, 'Invalid JSON payload');
  }

  if (isMongoCastError(err)) {
    const field = err.path ?? 'id';
    return new AppError(
      HTTP_STATUS.BAD_REQUEST,
      ERROR_CODES.VALIDATION_ERROR,
      'Request validation failed',
      [{ field, message: `Invalid value for ${field}` }],
    );
  }

  if (isMongoDuplicateKeyError(err)) {
    return new AppError(
      HTTP_STATUS.BAD_REQUEST,
      ERROR_CODES.VALIDATION_ERROR,
      'Request validation failed',
      [{ field: 'email', message: 'Duplicate value violates unique constraint' }],
    );
  }

  if (err instanceof Error) {
    return new InternalError(
      process.env.NODE_ENV === 'production' ? 'An unexpected error occurred' : err.message,
    );
  }

  return new InternalError();
}
