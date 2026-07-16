import { Router } from 'express';
import { API_PREFIX, HEALTH_PATH, TICKETS_PATH, USERS_PATH } from '../constants/apiPaths.js';
import healthRoutes from './health.routes.js';
import ticketRoutes from './ticket.routes.js';
import userRoutes from './user.routes.js';

const apiRouter = Router();

apiRouter.use(HEALTH_PATH, healthRoutes);
apiRouter.use(USERS_PATH, userRoutes);
apiRouter.use(TICKETS_PATH, ticketRoutes);

export { apiRouter, API_PREFIX };
