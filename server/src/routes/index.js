import { Router } from 'express';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { createTaskRouter } from './taskRoutes.js';

export function createApiRouter({ taskController, checkDbHealth }) {
  const router = Router();

  router.get(
    '/health',
    asyncHandler(async (_req, res) => {
      try {
        await checkDbHealth();
        res.status(200).json({
          status: 'ok',
          database: 'connected',
          timestamp: new Date().toISOString(),
        });
      } catch {
        res.status(503).json({
          status: 'degraded',
          database: 'disconnected',
          timestamp: new Date().toISOString(),
        });
      }
    }),
  );

  router.use('/tasks', createTaskRouter(taskController));

  return router;
}
