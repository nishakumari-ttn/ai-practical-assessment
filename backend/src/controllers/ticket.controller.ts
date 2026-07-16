import type { Request, Response } from 'express';
import { HTTP_STATUS } from '../constants/httpStatus.js';
import { ticketService } from '../services/ticket.service.js';
import { getRouteParam } from '../utils/getRouteParam.js';

export async function createTicket(req: Request, res: Response): Promise<void> {
  const ticket = await ticketService.createTicket(req.body);
  res.status(HTTP_STATUS.CREATED).json(ticket);
}

export async function listTickets(req: Request, res: Response): Promise<void> {
  const result = await ticketService.listTickets(req.query);
  res.status(HTTP_STATUS.OK).json(result);
}

export async function getTicketById(req: Request, res: Response): Promise<void> {
  const ticket = await ticketService.getTicketById(getRouteParam(req.params.id));
  res.status(HTTP_STATUS.OK).json(ticket);
}

export async function updateTicket(req: Request, res: Response): Promise<void> {
  const ticket = await ticketService.updateTicket(getRouteParam(req.params.id), req.body);
  res.status(HTTP_STATUS.OK).json(ticket);
}
