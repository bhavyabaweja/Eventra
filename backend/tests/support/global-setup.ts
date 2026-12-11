import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import pg from 'pg';
import { assertIsTestDatabaseName, getTestDatabaseUrl } from './test-database.js';

/**
 * Wipes the test database's schema. Because the schema is rebuilt from the migration history
 * on every run, leftover rows can never make a new migration fail, and the migrations are
 * proven to apply from scratch. Refuses to run unless the live connection is a test database.
 */
async function recreateSchema(testDatabaseUrl: string): Promise<void> {
  const client = new pg.Client({ connectionString: testDatabaseUrl });
  await client.connect();
  try {
    const { rows } = await client.query<{ name: string }>('SELECT current_database() AS name');
    assertIsTestDatabaseName(rows[0]?.name ?? '', 'the connected database');
    await client.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  } finally {
    await client.end();
  }
}

/**
 * Runs once before the whole test run, in the main Vitest process.
 * Rebuilds the test database from the real migrations so integration tests start from the real
 * schema. Workers do not inherit anything set here; they receive DATABASE_URL from `test.env`
 * in vitest.config.ts, which uses the same getTestDatabaseUrl().
 */
export default async function setup(): Promise<void> {
  const testDatabaseUrl = getTestDatabaseUrl();
  await recreateSchema(testDatabaseUrl);

  const prismaCli = createRequire(import.meta.url).resolve('prisma/build/index.js');
  execFileSync(process.execPath, [prismaCli, 'migrate', 'deploy'], {
    cwd: resolve(import.meta.dirname, '../..'),
    env: { ...process.env, DATABASE_URL: testDatabaseUrl },
    stdio: 'pipe',
  });
}
