import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { checkDatabaseHealth, query } from './config/database.js';
import { env } from './config/env.js';
import { createTaskController } from './controllers/taskController.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createTaskRepository } from './repositories/taskRepository.js';
import { createApiRouter } from './routes/index.js';
import { createTaskService } from './services/taskService.js';

export function createApp(options = {}) {
  const db = options.db ?? { query };
  const taskRepository = options.taskRepository ?? createTaskRepository(db);
  const taskService = options.taskService ?? createTaskService(taskRepository);
  const taskController = createTaskController(taskService);
  const checkDbHealth = options.checkDbHealth ?? checkDatabaseHealth;
  const corsOrigins = options.corsOrigins ?? env.corsOrigins;

  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        // Allow same-origin requests, curl/server-to-server calls, and configured origins
        if (!origin || corsOrigins.includes('*') || corsOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type'],
    }),
  );

  if (!env.isTest && options.enableLogging !== false) {
    app.use(morgan(env.isProduction ? 'combined' : 'dev'));
  }

  app.use(express.json({ limit: '16kb' }));

  app.use('/api', createApiRouter({ taskController, checkDbHealth }));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
