import express, { type Express } from 'express';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import type { AuthService } from './modules/auth/auth.service.js';
import type { TokenVerifier } from './modules/auth/token-verifier.js';
import { createBookingRouter } from './modules/bookings/booking.routes.js';
import type { BookingService } from './modules/bookings/booking.service.js';
import { createEventRouter } from './modules/events/event.routes.js';
import type { EventService } from './modules/events/event.service.js';
import { errorHandler } from './shared/error-handler.js';
import { NotFoundError } from './shared/errors.js';

/** Everything the HTTP layer needs, wired together in composition-root.ts. */
export interface AppDependencies {
  authService: AuthService;
  tokenVerifier: TokenVerifier;
  eventService: EventService;
  bookingService: BookingService;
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
  app.use('/api/events', createEventRouter(dependencies.eventService, dependencies.tokenVerifier));

  app.use('/api', createBookingRouter(dependencies.bookingService, dependencies.tokenVerifier));

  app.use(() => {
    throw new NotFoundError('ROUTE_NOT_FOUND', 'No such endpoint');
  });

  // Must be registered last so it catches errors from everything above
  app.use(errorHandler);

  return app;
}
