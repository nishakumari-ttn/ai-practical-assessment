import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError.js';
import { ERROR_CODES } from '../constants/errorCodes.js';
import { HTTP_STATUS } from '../constants/httpStatus.js';
import { formatErrorResponse, normalizeError } from '../utils/errorResponse.js';
import { logClientError, logServerError, shouldLogAsWarning } from '../utils/logger.js';

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  const appError = normalizeError(err);

  if (shouldLogAsWarning(appError.statusCode)) {
    logClientError(appError, req);
  } else {
    logServerError(err, req);
  }

  res.status(appError.statusCode).json(formatErrorResponse(appError));
}

/** Handles invalid JSON payloads from express.json(). */
export function jsonSyntaxErrorHandler(
  err: unknown,
  _req: Request,
  _res: Response,
  next: NextFunction,
): void {
  if (err instanceof SyntaxError && 'body' in err) {
    next(
      new AppError(HTTP_STATUS.BAD_REQUEST, ERROR_CODES.BAD_REQUEST, 'Invalid JSON payload'),
    );
    return;
  }

  next(err);
}
