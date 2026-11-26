import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { closePool, getPool } from '../config/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATABASE_DIR = path.resolve(__dirname, '../../../database');

async function runSqlFile(pool, fileName) {
  const filePath = path.join(DATABASE_DIR, fileName);
  const sql = await fs.readFile(filePath, 'utf8');
  await pool.query(sql);
  console.log(`Applied ${fileName} successfully.`);
}

async function waitForDatabase(pool, maxAttempts = 8, delayMs = 2000) {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await pool.query('SELECT 1');
      return;
    } catch (error) {
      if (attempt === maxAttempts) {
        throw error;
      }
      console.log(
        `Waiting for PostgreSQL (attempt ${attempt}/${maxAttempts}): ${error.message}`,
      );
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

async function main() {
  const shouldSeed = process.argv.includes('--seed');
  const pool = getPool();

  try {
    await waitForDatabase(pool);
    await runSqlFile(pool, 'schema.sql');
    if (shouldSeed) {
      await runSqlFile(pool, 'seed.sql');
    }
  } finally {
    await closePool();
  }
}

main().catch((error) => {
  console.error('Database initialization failed:', error.message);
  process.exit(1);
});
