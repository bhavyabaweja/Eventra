import { parse } from 'dotenv';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** The only database the test suite may ever wipe. An exact match, not a naming pattern. */
export const TEST_DATABASE_NAME = 'eventra_test';

/** The subset of PrismaClient the safety guard needs, so it can be faked in unit tests. */
export interface QueryableDatabase {
  $queryRaw(query: TemplateStringsArray): Promise<unknown>;
}

/** Extracts the database name from a PostgreSQL connection URL. */
export function databaseNameFromUrl(connectionUrl: string): string {
  return decodeURIComponent(new URL(connectionUrl).pathname.replace(/^\//, ''));
}

export function assertIsTestDatabaseName(name: string, source: string): void {
  if (name !== TEST_DATABASE_NAME) {
    throw new Error(
      `Refusing to continue: ${source} is "${name}", but only "${TEST_DATABASE_NAME}" may be wiped.`,
    );
  }
}

/**
 * Resolves the test database URL from DATABASE_TEST_URL (process env first, then the
 * repository-root .env file) and refuses any database not named exactly "eventra_test".
 * The file is parsed rather than loaded, so the development DATABASE_URL never leaks
 * into the test process environment.
 */
export function getTestDatabaseUrl(): string {
  const envFile = resolve(import.meta.dirname, '../../../.env');
  const fromFile = existsSync(envFile) ? parse(readFileSync(envFile)) : {};
  const url = process.env['DATABASE_TEST_URL'] ?? fromFile['DATABASE_TEST_URL'];

  if (!url) {
    throw new Error('DATABASE_TEST_URL is not set. Copy .env.example to .env and fill it in.');
  }
  assertIsTestDatabaseName(databaseNameFromUrl(url), 'the database named in DATABASE_TEST_URL');
  return url;
}

/**
 * Asks the server which database this connection really uses and throws unless it is
 * exactly "eventra_test". Call this before any destructive operation: it checks the live connection, not
 * just the configured URL.
 */
export async function assertConnectedToTestDatabase(database: QueryableDatabase): Promise<void> {
  const rows = (await database.$queryRaw`SELECT current_database() AS name`) as { name: string }[];
  const name = rows[0]?.name ?? '';
  assertIsTestDatabaseName(name, 'the connected database');
}

/** Empties every table. Refuses to run unless connected to a test database. */
export async function resetDatabase(
  database: QueryableDatabase & { $executeRawUnsafe(query: string): Promise<number> },
): Promise<void> {
  await assertConnectedToTestDatabase(database);
  await database.$executeRawUnsafe(
    'TRUNCATE TABLE bookings, events, users RESTART IDENTITY CASCADE',
  );
}
