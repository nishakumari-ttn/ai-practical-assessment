import type { Request, Response } from 'express';
import { HTTP_STATUS } from '../constants/httpStatus.js';
import { userService } from '../services/user.service.js';

export async function listUsers(_req: Request, res: Response): Promise<void> {
  const users = await userService.listUsers();
  res.status(HTTP_STATUS.OK).json(users);
}
