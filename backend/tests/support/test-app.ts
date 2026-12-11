import type { Express } from 'express';
import { createApp } from '../../src/app.js';
import { buildAppDependencies, type AppConfig } from '../../src/composition-root.js';
import type { PrismaClient } from '../../src/shared/database.js';

/** A fixed, obviously fake secret for tests. Real secrets only ever come from the environment. */
export const TEST_JWT_SECRET = 'test-only-secret-that-is-at-least-32-characters-long';

/** The real application wired to the given database, using the cheapest bcrypt cost. */
export function createTestApp(database: PrismaClient, overrides: Partial<AppConfig> = {}): Express {
  return createApp(
    buildAppDependencies(database, { bcryptCost: 4, jwtSecret: TEST_JWT_SECRET, ...overrides }),
  );
}
