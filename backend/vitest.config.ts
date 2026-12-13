import { defineConfig } from 'vitest/config';
import { getTestDatabaseUrl } from './tests/support/test-database.js';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
    globalSetup: ['./tests/support/global-setup.ts'],
    // Test workers get the test database as DATABASE_URL. globalSetup runs in a separate
    // scope, so this is the one place that hands the URL to the workers.
    env: { DATABASE_URL: getTestDatabaseUrl() },
    // Integration tests share one Postgres test database, so test files
    // must not run in parallel or they would truncate each other's data.
    fileParallelism: false,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: [
        'src/**/*.test.ts',
        'src/server.ts',
        'src/seed.ts',
        'src/load-env.ts',
        'src/generated/**',
      ],
      reporter: ['text', 'html', 'json-summary'],
    },
  },
});
