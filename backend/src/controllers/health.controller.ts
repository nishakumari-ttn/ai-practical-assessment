import type { Request, Response } from 'express';
import { HTTP_STATUS } from '../constants/httpStatus.js';

export function getHealth(_req: Request, res: Response): void {
  res.status(HTTP_STATUS.OK).json({
    status: 'ok',
  });
}
