import type { Request, Response } from 'express';
import { AppError } from '../errors/AppError.js';
import { ERROR_CODES } from '../constants/errorCodes.js';
import { HTTP_STATUS } from '../constants/httpStatus.js';
import { formatErrorResponse } from '../utils/errorResponse.js';
import { logClientError } from '../utils/logger.js';

export function notFoundHandler(req: Request, res: Response): void {
  const error = new AppError(
    HTTP_STATUS.NOT_FOUND,
    ERROR_CODES.ROUTE_NOT_FOUND,
    'Route not found',
  );

  logClientError(error, req);
  res.status(HTTP_STATUS.NOT_FOUND).json(formatErrorResponse(error));
}
