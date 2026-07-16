import type { NextFunction, Request, Response, RequestHandler } from 'express';

type RequestHandlerFn = (
  req: Request,
  res: Response,
  next: NextFunction,
) => void | Promise<void>;

/**
 * Wraps route handlers so rejected promises reach error middleware.
 * Full error taxonomy is implemented in TASK-004.
 */
export function asyncHandler(fn: RequestHandlerFn): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
