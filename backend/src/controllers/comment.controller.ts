import type { Request, Response } from 'express';
import { HTTP_STATUS } from '../constants/httpStatus.js';
import { commentService } from '../services/comment.service.js';
import { getRouteParam } from '../utils/getRouteParam.js';

export async function createComment(req: Request, res: Response): Promise<void> {
  const comment = await commentService.createComment(getRouteParam(req.params.ticketId), req.body);
  res.status(HTTP_STATUS.CREATED).json(comment);
}
