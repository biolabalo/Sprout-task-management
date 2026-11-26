import pg from 'pg';
import { loadEnv } from './env.js';

const { Pool } = pg;

let sharedPool = null;

export function buildPoolConfig(dbConfig = loadEnv().db) {
  const baseOptions = {
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    ssl: dbConfig.ssl,
  };

  if (dbConfig.connectionString) {
    return {
      ...baseOptions,
      connectionString: dbConfig.connectionString,
    };
  }

  return {
    ...baseOptions,
    host: dbConfig.host,
    port: dbConfig.port,
    database: dbConfig.database,
    user: dbConfig.user,
    password: dbConfig.password,
  };
}

export function createDatabasePool(dbConfig) {
  const pool = new Pool(buildPoolConfig(dbConfig));

  pool.on('error', (err) => {
    console.error('Unexpected idle PostgreSQL client error:', err.message);
  });

  return pool;
}

export function getPool() {
  if (!sharedPool) {
    sharedPool = createDatabasePool();
  }
  return sharedPool;
}

export async function query(text, params = []) {
  return getPool().query(text, params);
}

export async function checkDatabaseHealth(pool = getPool()) {
  await pool.query('SELECT 1');
  return true;
}

export async function closePool() {
  if (sharedPool) {
    const poolToClose = sharedPool;
    sharedPool = null;
    await poolToClose.end();
  }
}
