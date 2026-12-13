import { Router } from 'express';
import { requireId, parseWith } from '../../shared/validation.js';
import { authenticate, requireRole } from '../auth/auth.middleware.js';
import type { TokenVerifier } from '../auth/token-verifier.js';
import { EventNotFoundError } from './event.errors.js';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsSchema,
  updateEventSchema,
} from './event.schemas.js';
import type { EventService } from './event.service.js';

const eventId = (value: unknown) => requireId(value, () => new EventNotFoundError());

/** Mounted at /api/events. Every route needs a token; writes also need the ADMIN role. */
export function createEventRouter(events: EventService, verifier: TokenVerifier): Router {
  const router = Router();
  const signedIn = authenticate(verifier);
  const adminOnly = requireRole('ADMIN');

  router.get('/', signedIn, async (_req, res) => {
    res.json({ events: await events.findUpcoming() });
  });

  router.get('/search', signedIn, async (req, res) => {
    const filters = parseWith(searchEventsSchema, req.query);
    res.json({ events: await events.findUpcoming(filters) });
  });

  router.post('/', signedIn, adminOnly, async (req, res) => {
    const event = await events.create(parseWith(createEventSchema, req.body));
    res.status(201).json({ event });
  });

  router.put('/:id', signedIn, adminOnly, async (req, res) => {
    const id = eventId(req.params['id']);
    res.json({ event: await events.update(id, parseWith(updateEventSchema, req.body)) });
  });

  router.delete('/:id', signedIn, adminOnly, async (req, res) => {
    await events.delete(eventId(req.params['id']));
    res.status(204).end();
  });

  router.post('/:id/add-seats', signedIn, adminOnly, async (req, res) => {
    const id = eventId(req.params['id']);
    const { seats } = parseWith(addSeatsSchema, req.body);
    res.json({ event: await events.addSeats(id, seats) });
  });

  return router;
}
