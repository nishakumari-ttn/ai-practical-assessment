import { Router } from 'express';
import * as commentController from '../controllers/comment.controller.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = Router({ mergeParams: true });

/** POST /api/tickets/:ticketId/comments — stub (TASK-006) */
router.post('/', asyncHandler(commentController.createComment));

export default router;
