export function createTaskController(taskService) {
  return {
    async getTasks(req, res) {
      const { tasks, meta } = await taskService.listTasks(req.query.status);
      res.status(200).json({
        data: tasks,
        meta,
      });
    },

    async createTask(req, res) {
      const task = await taskService.createTask(req.body);
      res
        .status(201)
        .location(`/api/tasks/${task.id}`)
        .json({
          message: 'Task created successfully.',
          data: task,
        });
    },

    async updateTaskStatus(req, res) {
      const task = await taskService.updateTaskStatus(req.params.id, req.body);
      res.status(200).json({
        message: 'Task status updated successfully.',
        data: task,
      });
    },
  };
}
