import type { Request } from 'express';
import { AppError } from '../errors/AppError.js';
import { HTTP_STATUS } from '../constants/httpStatus.js';

function formatLogContext(req: Request): string {
  return `${req.method} ${req.originalUrl}`;
}

export function logClientError(error: AppError, req: Request): void {
  console.warn(
    `[warn] ${formatLogContext(req)} — ${error.code}: ${error.message}`,
  );
}

export function logServerError(error: unknown, req: Request): void {
  console.error(`[error] ${formatLogContext(req)}`);
  if (error instanceof Error) {
    console.error(error.stack ?? error.message);
  } else {
    console.error(error);
  }
}

export function shouldLogAsWarning(statusCode: number): boolean {
  return statusCode >= HTTP_STATUS.BAD_REQUEST && statusCode < HTTP_STATUS.INTERNAL_SERVER_ERROR;
}
