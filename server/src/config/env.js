import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load server/.env if present without overriding explicitly supplied env vars
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function parsePort(rawValue, fallback) {
  const parsed = Number.parseInt(rawValue ?? '', 10);
  return Number.isInteger(parsed) && parsed > 0 && parsed <= 65535
    ? parsed
    : fallback;
}

function parseCorsOrigins(rawValue) {
  if (!rawValue) {
    return ['http://localhost:5173', 'http://127.0.0.1:5173'];
  }
  return rawValue
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function loadEnv() {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const isTest = nodeEnv === 'test';
  const connectionString = isTest
    ? process.env.TEST_DATABASE_URL || process.env.DATABASE_URL || ''
    : process.env.DATABASE_URL || '';

  return {
    nodeEnv,
    isProduction: nodeEnv === 'production',
    isTest,
    serveClient: process.env.SERVE_CLIENT === 'true',
    port: parsePort(process.env.PORT, 4000),
    corsOrigins: parseCorsOrigins(process.env.CORS_ORIGIN),
    db: {
      connectionString,
      host: process.env.DB_HOST || 'localhost',
      port: parsePort(process.env.DB_PORT, 5432),
      database:
        process.env.DB_NAME ||
        (isTest ? 'sprout_tasks_test' : 'sprout_tasks'),
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || '',
      ssl:
        process.env.DB_SSL === 'true'
          ? { rejectUnauthorized: false }
          : false,
    },
  };
}

export const env = loadEnv();
