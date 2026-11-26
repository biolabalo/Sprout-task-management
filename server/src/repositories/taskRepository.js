import { TASK_STATUSES } from '../constants/taskStatuses.js';

const TASK_COLUMNS = 'id, title, description, status, created_at, updated_at';

export function createTaskRepository(db) {
  return {
    async findAll(status = null) {
      if (status) {
        const result = await db.query(
          `SELECT ${TASK_COLUMNS}
           FROM tasks
           WHERE status = $1
           ORDER BY created_at DESC, id DESC`,
          [status],
        );
        return result.rows;
      }

      const result = await db.query(
        `SELECT ${TASK_COLUMNS}
         FROM tasks
         ORDER BY created_at DESC, id DESC`,
      );
      return result.rows;
    },

    async countByStatus() {
      const result = await db.query(
        `SELECT status, COUNT(*)::int AS count
         FROM tasks
         GROUP BY status`,
      );

      const counts = { all: 0 };
      for (const status of TASK_STATUSES) {
        counts[status] = 0;
      }

      for (const row of result.rows) {
        if (Object.hasOwn(counts, row.status)) {
          counts[row.status] = Number(row.count);
          counts.all += Number(row.count);
        }
      }

      return counts;
    },

    async findById(id) {
      const result = await db.query(
        `SELECT ${TASK_COLUMNS}
         FROM tasks
         WHERE id = $1`,
        [id],
      );
      return result.rows[0] ?? null;
    },

    async create({ title, description, status }) {
      const result = await db.query(
        `INSERT INTO tasks (title, description, status)
         VALUES ($1, $2, $3)
         RETURNING ${TASK_COLUMNS}`,
        [title, description, status],
      );
      return result.rows[0];
    },

    async updateStatus(id, status) {
      const result = await db.query(
        `UPDATE tasks
         SET status = $1
         WHERE id = $2
         RETURNING ${TASK_COLUMNS}`,
        [status, id],
      );
      return result.rows[0] ?? null;
    },
  };
}
