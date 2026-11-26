import { expect } from 'chai';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { TASK_STATUSES } from '../../src/constants/taskStatuses.js';

function createInMemoryTaskRepository(initialTasks = []) {
  let nextId = initialTasks.reduce((max, t) => Math.max(max, t.id), 0) + 1;
  const store = initialTasks.map((task) => ({ ...task }));

  return {
    async findAll(status = null) {
      const filtered = status
        ? store.filter((task) => task.status === status)
        : store;
      return [...filtered].sort((a, b) => b.id - a.id);
    },

    async countByStatus() {
      const counts = { all: store.length };
      for (const status of TASK_STATUSES) {
        counts[status] = store.filter((task) => task.status === status).length;
      }
      return counts;
    },

    async create({ title, description, status }) {
      const now = new Date().toISOString();
      const created = {
        id: nextId++,
        title,
        description,
        status,
        created_at: now,
        updated_at: now,
      };
      store.push(created);
      return { ...created };
    },

    async updateStatus(id, status) {
      const task = store.find((item) => item.id === id);
      if (!task) {
        return null;
      }
      task.status = status;
      task.updated_at = new Date().toISOString();
      return { ...task };
    },
  };
}

describe('Task API HTTP Contract (Unit / In-Memory)', () => {
  let app;

  beforeEach(() => {
    const repo = createInMemoryTaskRepository([
      {
        id: 1,
        title: 'Write database schema',
        description: 'Define PostgreSQL tasks table',
        status: 'Completed',
        created_at: '2026-11-25T10:00:00.000Z',
        updated_at: '2026-11-25T10:00:00.000Z',
      },
      {
        id: 2,
        title: 'Build React task board',
        description: 'Implement responsive filter and creation form',
        status: 'In Progress',
        created_at: '2026-11-26T10:00:00.000Z',
        updated_at: '2026-11-26T10:00:00.000Z',
      },
    ]);

    app = createApp({
      taskRepository: repo,
      checkDbHealth: async () => true,
      enableLogging: false,
    });
  });

  describe('GET /api/health', () => {
    it('returns 200 when database health check succeeds', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).to.equal(200);
      expect(res.body.status).to.equal('ok');
      expect(res.body.database).to.equal('connected');
    });

    it('returns 503 when database health check fails', async () => {
      const degradedApp = createApp({
        taskRepository: createInMemoryTaskRepository(),
        checkDbHealth: async () => {
          throw new Error('DB down');
        },
        enableLogging: false,
      });

      const res = await request(degradedApp).get('/api/health');
      expect(res.status).to.equal(503);
      expect(res.body.database).to.equal('disconnected');
    });
  });

  describe('GET /api/tasks', () => {
    it('retrieves all tasks with accurate status counts', async () => {
      const res = await request(app).get('/api/tasks');

      expect(res.status).to.equal(200);
      expect(res.body.data).to.be.an('array').with.lengthOf(2);
      expect(res.body.meta).to.deep.equal({
        total: 2,
        filter: null,
        counts: {
          all: 2,
          Pending: 0,
          'In Progress': 1,
          Completed: 1,
        },
      });
    });

    it('filters tasks by valid status query parameter', async () => {
      const res = await request(app).get('/api/tasks').query({ status: 'Completed' });

      expect(res.status).to.equal(200);
      expect(res.body.data).to.have.lengthOf(1);
      expect(res.body.data[0].status).to.equal('Completed');
      expect(res.body.meta.filter).to.equal('Completed');
      expect(res.body.meta.counts.all).to.equal(2);
    });

    it('rejects an invalid status filter with 400', async () => {
      const res = await request(app).get('/api/tasks').query({ status: 'Cancelled' });

      expect(res.status).to.equal(400);
      expect(res.body.code).to.equal('VALIDATION_ERROR');
    });
  });

  describe('POST /api/tasks', () => {
    it('creates a new task and returns 201 with Location header', async () => {
      const res = await request(app).post('/api/tasks').send({
        title: 'Add Mocha test suite',
        description: 'Cover valid and invalid API paths',
      });

      expect(res.status).to.equal(201);
      expect(res.headers.location).to.equal('/api/tasks/3');
      expect(res.body.message).to.equal('Task created successfully.');
      expect(res.body.data).to.include({
        id: 3,
        title: 'Add Mocha test suite',
        description: 'Cover valid and invalid API paths',
        status: 'Pending',
      });
    });

    it('rejects task submission with missing or invalid data', async () => {
      const res = await request(app).post('/api/tasks').send({
        title: '   ',
        status: 'NotAStatus',
      });

      expect(res.status).to.equal(400);
      expect(res.body.code).to.equal('VALIDATION_ERROR');
      expect(res.body.details).to.have.lengthOf(2);
    });

    it('returns 400 on malformed JSON payloads', async () => {
      const res = await request(app)
        .post('/api/tasks')
        .set('Content-Type', 'application/json')
        .send('{"title": "broken json"');

      expect(res.status).to.equal(400);
      expect(res.body.code).to.equal('INVALID_JSON');
    });
  });

  describe('PATCH /api/tasks/:id/status', () => {
    it('updates an existing task status and returns 200', async () => {
      const res = await request(app)
        .patch('/api/tasks/2/status')
        .send({ status: 'Completed' });

      expect(res.status).to.equal(200);
      expect(res.body.data.id).to.equal(2);
      expect(res.body.data.status).to.equal('Completed');
    });

    it('returns 404 when updating a task that does not exist', async () => {
      const res = await request(app)
        .patch('/api/tasks/999/status')
        .send({ status: 'Completed' });

      expect(res.status).to.equal(404);
      expect(res.body.code).to.equal('NOT_FOUND');
    });

    it('returns 400 for non-integer task IDs or invalid status values', async () => {
      const badIdRes = await request(app)
        .patch('/api/tasks/not-an-id/status')
        .send({ status: 'Completed' });
      expect(badIdRes.status).to.equal(400);
      expect(badIdRes.body.code).to.equal('INVALID_ID');

      const badStatusRes = await request(app)
        .patch('/api/tasks/2/status')
        .send({ status: 'Invalid' });
      expect(badStatusRes.status).to.equal(400);
      expect(badStatusRes.body.code).to.equal('VALIDATION_ERROR');
    });
  });

  describe('Error & 404 Handling', () => {
    it('returns 404 JSON for unknown routes', async () => {
      const res = await request(app).get('/api/unknown');
      expect(res.status).to.equal(404);
      expect(res.body.code).to.equal('ROUTE_NOT_FOUND');
    });

    it('returns 503 when database refuses connection and 500 for unexpected errors without leaking stack traces', async () => {
      const connRefusedApp = createApp({
        taskRepository: {
          async findAll() {
            const err = new Error('connect ECONNREFUSED');
            err.code = 'ECONNREFUSED';
            throw err;
          },
          async countByStatus() {
            return { all: 0, Pending: 0, 'In Progress': 0, Completed: 0 };
          },
        },
        enableLogging: false,
      });

      const res503 = await request(connRefusedApp).get('/api/tasks');
      expect(res503.status).to.equal(503);
      expect(res503.body.code).to.equal('DATABASE_UNAVAILABLE');

      const crashApp = createApp({
        taskRepository: {
          async findAll() {
            throw new Error('Sensitive internal failure detail');
          },
          async countByStatus() {
            return { all: 0, Pending: 0, 'In Progress': 0, Completed: 0 };
          },
        },
        enableLogging: false,
      });

      const res500 = await request(crashApp).get('/api/tasks');
      expect(res500.status).to.equal(500);
      expect(res500.body.code).to.equal('INTERNAL_SERVER_ERROR');
      expect(JSON.stringify(res500.body)).to.not.include('Sensitive internal');
    });
  });
});
