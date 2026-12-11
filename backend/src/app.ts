import express, { type Express } from 'express';
import type { AuthService } from './modules/auth/auth.service.js';

/** Everything the HTTP layer needs, wired together in composition-root.ts. */
export interface AppDependencies {
  authService: AuthService;
}

/**
 * Builds the Express application without starting an HTTP server,
 * so tests can exercise it directly through Supertest.
 */
export function createApp(_dependencies: AppDependencies): Express {
  const app = express();

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  return app;
}
