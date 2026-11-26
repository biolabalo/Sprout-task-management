import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect } from 'chai';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { createDatabasePool } from '../../src/config/database.js';
import { loadEnv } from '../../src/config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SCHEMA_PATH = path.resolve(__dirname, '../../../database/schema.sql');

describe('Task Management API — PostgreSQL Integration Tests', () => {
  let pool;
  let app;

  before(async () => {
    const env = loadEnv();
    pool = createDatabasePool(env.db);

    // Ensure schema is applied on the target PostgreSQL test database
    const schemaSql = await fs.readFile(SCHEMA_PATH, 'utf8');
    await pool.query(schemaSql);

    app = createApp({
      db: pool,
      checkDbHealth: async () => {
        await pool.query('SELECT 1');
        return true;
      },
      enableLogging: false,
    });
  });

  beforeEach(async () => {
    await pool.query('TRUNCATE TABLE tasks RESTART IDENTITY');
  });

  after(async () => {
    if (pool) {
      await pool.end();
    }
  });

  describe('1. Successfully retrieving tasks (GET /api/tasks)', () => {
    it('returns an empty list and zeroed counts when no tasks exist', async () => {
      const res = await request(app).get('/api/tasks');

      expect(res.status).to.equal(200);
      expect(res.body.data).to.deep.equal([]);
      expect(res.body.meta).to.deep.equal({
        total: 0,
        filter: null,
        counts: {
          all: 0,
          Pending: 0,
          'In Progress': 0,
          Completed: 0,
        },
      });
    });

    it('returns all tasks sorted newest first and supports status filtering', async () => {
      await pool.query(
        `INSERT INTO tasks (title, description, status, created_at)
         VALUES
           ('Older task', 'Created first', 'Pending', NOW() - INTERVAL '2 hours'),
           ('Active task', 'Currently underway', 'In Progress', NOW() - INTERVAL '1 hour'),
           ('Finished task', 'All done', 'Completed', NOW())`,
      );

      const allRes = await request(app).get('/api/tasks');
      expect(allRes.status).to.equal(200);
      expect(allRes.body.data).to.have.lengthOf(3);
      expect(allRes.body.data.map((t) => t.title)).to.deep.equal([
        'Finished task',
        'Active task',
        'Older task',
      ]);
      expect(allRes.body.meta.counts).to.deep.equal({
        all: 3,
        Pending: 1,
        'In Progress': 1,
        Completed: 1,
      });

      const filteredRes = await request(app)
        .get('/api/tasks')
        .query({ status: 'In Progress' });
      expect(filteredRes.status).to.equal(200);
      expect(filteredRes.body.data).to.have.lengthOf(1);
      expect(filteredRes.body.data[0].title).to.equal('Active task');
      expect(filteredRes.body.meta.filter).to.equal('In Progress');
      expect(filteredRes.body.meta.counts.all).to.equal(3);
    });
  });

  describe('2. Successfully creating a task (POST /api/tasks)', () => {
    it('persists a new task with default Pending status and timestamps', async () => {
      const res = await request(app).post('/api/tasks').send({
        title: '  Deploy staging environment  ',
        description: '  Verify health check and migrations  ',
      });

      expect(res.status).to.equal(201);
      expect(res.headers.location).to.equal(`/api/tasks/${res.body.data.id}`);
      expect(res.body.data).to.include({
        title: 'Deploy staging environment',
        description: 'Verify health check and migrations',
        status: 'Pending',
      });
      expect(res.body.data.id).to.be.a('number');
      expect(new Date(res.body.data.created_at).getTime()).to.be.a('number');

      // Confirm row exists in PostgreSQL
      const dbResult = await pool.query('SELECT * FROM tasks WHERE id = $1', [
        res.body.data.id,
      ]);
      expect(dbResult.rows).to.have.lengthOf(1);
      expect(dbResult.rows[0].title).to.equal('Deploy staging environment');
    });

    it('creates a task with an explicit allowed initial status', async () => {
      const res = await request(app).post('/api/tasks').send({
        title: 'Review pull request #14',
        status: 'In Progress',
      });

      expect(res.status).to.equal(201);
      expect(res.body.data.status).to.equal('In Progress');
      expect(res.body.data.description).to.equal('');
    });
  });

  describe('3. Rejecting invalid or missing required data (POST /api/tasks)', () => {
    it('rejects a request missing the required title without inserting into SQL', async () => {
      const res = await request(app).post('/api/tasks').send({
        description: 'No title provided',
      });

      expect(res.status).to.equal(400);
      expect(res.body.code).to.equal('VALIDATION_ERROR');
      expect(res.body.details[0].field).to.equal('title');

      const countRes = await pool.query('SELECT COUNT(*)::int AS count FROM tasks');
      expect(countRes.rows[0].count).to.equal(0);
    });

    it('rejects blank whitespace titles, invalid statuses, and overly long titles', async () => {
      const blankRes = await request(app).post('/api/tasks').send({ title: '   ' });
      expect(blankRes.status).to.equal(400);

      const badStatusRes = await request(app).post('/api/tasks').send({
        title: 'Valid title',
        status: 'Deleted',
      });
      expect(badStatusRes.status).to.equal(400);

      const longTitleRes = await request(app).post('/api/tasks').send({
        title: 'T'.repeat(151),
      });
      expect(longTitleRes.status).to.equal(400);

      const countRes = await pool.query('SELECT COUNT(*)::int AS count FROM tasks');
      expect(countRes.rows[0].count).to.equal(0);
    });

    it('enforces CHECK constraints directly at the PostgreSQL table level', async () => {
      let caughtError = null;
      try {
        await pool.query(
          "INSERT INTO tasks (title, status) VALUES ('Constraint test', 'BogusStatus')",
        );
      } catch (err) {
        caughtError = err;
      }

      expect(caughtError).to.not.equal(null);
      expect(caughtError.code).to.equal('23514');
    });
  });

  describe('4. Successfully updating a task status (PATCH /api/tasks/:id/status)', () => {
    it('updates status in PostgreSQL and refreshes updated_at via trigger', async () => {
      const createdRes = await request(app).post('/api/tasks').send({
        title: 'Complete API integration tests',
        description: 'Run against real PostgreSQL',
      });
      const taskId = createdRes.body.data.id;

      // Move back updated_at slightly so we can observe the trigger updating it
      await pool.query(
        "UPDATE tasks SET updated_at = NOW() - INTERVAL '10 minutes' WHERE id = $1",
        [taskId],
      );
      const beforeUpdate = await pool.query(
        'SELECT updated_at FROM tasks WHERE id = $1',
        [taskId],
      );

      const patchRes = await request(app)
        .patch(`/api/tasks/${taskId}/status`)
        .send({ status: 'In Progress' });

      expect(patchRes.status).to.equal(200);
      expect(patchRes.body.data.id).to.equal(taskId);
      expect(patchRes.body.data.status).to.equal('In Progress');
      expect(new Date(patchRes.body.data.updated_at).getTime()).to.be.greaterThan(
        new Date(beforeUpdate.rows[0].updated_at).getTime(),
      );

      const completeRes = await request(app)
        .patch(`/api/tasks/${taskId}/status`)
        .send({ status: 'Completed' });

      expect(completeRes.status).to.equal(200);
      expect(completeRes.body.data.status).to.equal('Completed');

      const persisted = await pool.query(
        'SELECT status FROM tasks WHERE id = $1',
        [taskId],
      );
      expect(persisted.rows[0].status).to.equal('Completed');
    });
  });

  describe('5. Handling requests for a task that does not exist', () => {
    it('returns 404 when updating a non-existent task ID', async () => {
      const res = await request(app)
        .patch('/api/tasks/99999/status')
        .send({ status: 'Completed' });

      expect(res.status).to.equal(404);
      expect(res.body.code).to.equal('NOT_FOUND');
      expect(res.body.error).to.include('99999');
    });

    it('returns 400 when given a malformed task ID or invalid status value', async () => {
      const invalidIdRes = await request(app)
        .patch('/api/tasks/invalid-id/status')
        .send({ status: 'Completed' });
      expect(invalidIdRes.status).to.equal(400);
      expect(invalidIdRes.body.code).to.equal('INVALID_ID');

      const createdRes = await request(app)
        .post('/api/tasks')
        .send({ title: 'Existing task' });
      const invalidStatusRes = await request(app)
        .patch(`/api/tasks/${createdRes.body.data.id}/status`)
        .send({ status: 'InvalidStatus' });
      expect(invalidStatusRes.status).to.equal(400);
      expect(invalidStatusRes.body.code).to.equal('VALIDATION_ERROR');
    });
  });
});
