import { describe, expect, it, vi } from 'vitest';
import {
  assertConnectedToTestDatabase,
  databaseNameFromUrl,
  getTestDatabaseUrl,
  resetDatabase,
  type QueryableDatabase,
} from './test-database.js';

/** A fake connection that claims to be attached to the named database. */
function fakeConnectionTo(databaseName: string) {
  const executedStatements: string[] = [];
  const connection = {
    $queryRaw: () => Promise.resolve([{ name: databaseName }]),
    $executeRawUnsafe: (statement: string) => {
      executedStatements.push(statement);
      return Promise.resolve(0);
    },
  } satisfies QueryableDatabase & { $executeRawUnsafe(query: string): Promise<number> };
  return { connection, executedStatements };
}

describe('test database safety guard', () => {
  it('reads the database name from a connection URL', () => {
    expect(databaseNameFromUrl('postgresql://u:p@127.0.0.1:5432/eventra_test')).toBe(
      'eventra_test',
    );
  });

  it('resolves the configured test database URL, which names exactly eventra_test', () => {
    expect(databaseNameFromUrl(getTestDatabaseUrl())).toBe('eventra_test');
  });

  it('exposes the test database (not the dev database) to workers as DATABASE_URL', () => {
    expect(databaseNameFromUrl(process.env['DATABASE_URL'] ?? '')).toBe('eventra_test');
  });

  // Names that merely look like test databases must not pass: only eventra_test is ever wiped.
  const lookalikeDatabaseNames = [
    'eventra_dev',
    'other_test',
    'production_test',
    'eventra_test_backup',
    'Eventra_Test',
    'test',
    '',
  ];

  it.each(lookalikeDatabaseNames)(
    'refuses a DATABASE_TEST_URL that points at the database "%s"',
    (name) => {
      vi.stubEnv('DATABASE_TEST_URL', `postgresql://u:p@127.0.0.1:5432/${name}`);
      try {
        expect(() => getTestDatabaseUrl()).toThrow(/Refusing to continue/);
      } finally {
        vi.unstubAllEnvs();
      }
    },
  );

  it('accepts a connection to eventra_test', async () => {
    const { connection } = fakeConnectionTo('eventra_test');

    await expect(assertConnectedToTestDatabase(connection)).resolves.toBeUndefined();
  });

  it.each(lookalikeDatabaseNames)(
    'rejects a live connection to the database "%s"',
    async (name) => {
      const { connection } = fakeConnectionTo(name);

      await expect(assertConnectedToTestDatabase(connection)).rejects.toThrow(
        `connected database is "${name}"`,
      );
    },
  );

  it.each(lookalikeDatabaseNames)(
    'does not execute TRUNCATE on the database "%s"',
    async (name) => {
      const { connection, executedStatements } = fakeConnectionTo(name);

      await expect(resetDatabase(connection)).rejects.toThrow(/Refusing to continue/);
      expect(executedStatements).toEqual([]);
    },
  );

  it('truncates every table when connected to a test database', async () => {
    const { connection, executedStatements } = fakeConnectionTo('eventra_test');

    await resetDatabase(connection);

    expect(executedStatements).toHaveLength(1);
    expect(executedStatements[0]).toMatch(/^TRUNCATE TABLE bookings, events, users/);
  });
});
