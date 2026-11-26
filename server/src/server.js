import { createApp } from './app.js';
import { checkDatabaseHealth, closePool } from './config/database.js';
import { env } from './config/env.js';

const app = createApp();

let server;

async function start() {
  try {
    await checkDatabaseHealth();
    console.log('Connected to PostgreSQL database.');
  } catch (error) {
    console.warn(
      'Warning: PostgreSQL connection check failed at startup:',
      error.message,
    );
  }

  server = app.listen(env.port, () => {
    console.log(
      `Sprout Task Manager API listening on http://localhost:${env.port} (${env.nodeEnv})`,
    );
  });
}

async function shutdown(signal) {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);
  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }
    await closePool();
    console.log('HTTP server and database pool closed cleanly.');
    process.exit(0);
  } catch (error) {
    console.error('Error during shutdown:', error);
    process.exit(1);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

start();
