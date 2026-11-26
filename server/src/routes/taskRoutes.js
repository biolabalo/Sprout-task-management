import { Router } from 'express';
import { asyncHandler } from '../middleware/asyncHandler.js';

export function createTaskRouter(taskController) {
  const router = Router();

  router.get('/', asyncHandler(taskController.getTasks));
  router.post('/', asyncHandler(taskController.createTask));
  router.patch('/:id/status', asyncHandler(taskController.updateTaskStatus));

  return router;
}
