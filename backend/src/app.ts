import express, { type Express } from 'express';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import type { AuthService } from './modules/auth/auth.service.js';
import { errorHandler } from './shared/error-handler.js';

/** Everything the HTTP layer needs, wired together in composition-root.ts. */
export interface AppDependencies {
  authService: AuthService;
}

/**
 * Builds the Express application without starting an HTTP server,
 * so tests can exercise it directly through Supertest.
 */
export function createApp(dependencies: AppDependencies): Express {
  const app = express();

  app.use(express.json({ limit: '10kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api/auth', createAuthRouter(dependencies.authService));

  // Must be registered last so it catches errors from everything above
  app.use(errorHandler);

  return app;
}
