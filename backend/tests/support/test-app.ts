import type { Express } from 'express';
import { createApp } from '../../src/app.js';
import { buildAppDependencies } from '../../src/composition-root.js';
import type { PrismaClient } from '../../src/shared/database.js';

/** The real application wired to the given database, using the cheapest bcrypt cost. */
export function createTestApp(database: PrismaClient): Express {
  return createApp(buildAppDependencies(database, { bcryptCost: 4 }));
}
