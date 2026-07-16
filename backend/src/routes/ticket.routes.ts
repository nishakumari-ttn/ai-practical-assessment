import { Router } from 'express';
import * as ticketController from '../controllers/ticket.controller.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import commentRoutes from './comment.routes.js';

const router = Router();

/** Ticket route mount points per spec §6.1 — stubs until TASK-006 */
router.post('/', asyncHandler(ticketController.createTicket));
router.get('/', asyncHandler(ticketController.listTickets));
router.get('/:id', asyncHandler(ticketController.getTicketById));
router.patch('/:id', asyncHandler(ticketController.updateTicket));

/** Comment route mount point per spec §6.2 — stub until TASK-006 */
router.use('/:ticketId/comments', commentRoutes);

export default router;
