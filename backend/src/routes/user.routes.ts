import { Router } from 'express';
import * as userController from '../controllers/user.controller.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = Router();

/** GET /api/users — read-only seeded user list for attribution dropdowns (TASK-007) */
router.get('/', asyncHandler(userController.listUsers));

export default router;
