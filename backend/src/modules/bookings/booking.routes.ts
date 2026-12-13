import { Router } from 'express';
import { z } from 'zod';
import { parseWith, requireId } from '../../shared/validation.js';
import { authenticate, getAuthenticatedUser } from '../auth/auth.middleware.js';
import type { TokenVerifier } from '../auth/token-verifier.js';
import { EventNotFoundError } from '../events/event.errors.js';
import { MAX_CAPACITY } from '../events/event.js';
import { BookingNotFoundError } from './booking.errors.js';
import type { BookingService } from './booking.service.js';

const bookSchema = z.strictObject({
  tickets: z.number().int().min(1).max(MAX_CAPACITY),
});

/**
 * Mounted at /api. The caller is always taken from the token, never from the request, so
 * nobody can book, list or cancel on someone else's behalf.
 */
export function createBookingRouter(bookings: BookingService, verifier: TokenVerifier): Router {
  const router = Router();
  const signedIn = authenticate(verifier);

  router.post('/events/:id/book', signedIn, async (req, res) => {
    const eventId = requireId(req.params['id'], () => new EventNotFoundError());
    const { tickets } = parseWith(bookSchema, req.body);
    const booking = await bookings.book(getAuthenticatedUser(res).userId, eventId, tickets);
    res.status(201).json({ booking });
  });

  router.get('/bookings/me', signedIn, async (_req, res) => {
    res.json({ bookings: await bookings.findByUser(getAuthenticatedUser(res).userId) });
  });

  router.post('/bookings/:id/cancel', signedIn, async (req, res) => {
    const bookingId = requireId(req.params['id'], () => new BookingNotFoundError());
    res.json({ booking: await bookings.cancel(getAuthenticatedUser(res).userId, bookingId) });
  });

  return router;
}
