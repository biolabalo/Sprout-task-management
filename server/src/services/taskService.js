import { AppError } from '../errors/AppError.js';
import {
  validateCreateTaskPayload,
  validateStatusFilter,
  validateTaskId,
  validateUpdateStatusPayload,
} from '../validators/taskValidator.js';

export function createTaskService(taskRepository) {
  return {
    async listTasks(rawStatus) {
      const status = validateStatusFilter(rawStatus);
      const [tasks, counts] = await Promise.all([
        taskRepository.findAll(status),
        taskRepository.countByStatus(),
      ]);

      return {
        tasks,
        meta: {
          total: tasks.length,
          filter: status,
          counts,
        },
      };
    },

    async createTask(payload) {
      const validated = validateCreateTaskPayload(payload);
      return taskRepository.create(validated);
    },

    async updateTaskStatus(rawId, payload) {
      const id = validateTaskId(rawId);
      const { status } = validateUpdateStatusPayload(payload);

      const updatedTask = await taskRepository.updateStatus(id, status);
      if (!updatedTask) {
        throw new AppError(
          404,
          `Task with id ${id} was not found.`,
          'NOT_FOUND',
        );
      }

      return updatedTask;
    },
  };
}
