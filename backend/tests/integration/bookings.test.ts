import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type { Clock } from '../../src/shared/clock.js';
import { createPrismaClient, type PrismaClient } from '../../src/shared/database.js';
import { signInAs } from '../support/auth.js';
import { bookingData, eventData } from '../support/factories.js';
import { createTestApp } from '../support/test-app.js';
import { getTestDatabaseUrl, resetDatabase } from '../support/test-database.js';

const database = createPrismaClient(getTestDatabaseUrl());
const NOW = new Date('2029-06-01T12:00:00.000Z');
const clock: Clock = { now: () => NOW };
const app = createTestApp(database, { clock });
const MISSING_ID = '99999999-9999-4999-8999-999999999999';

let user: string;
let userId: string;
let other: string;
let otherId: string;
let admin: string;

beforeEach(async () => {
  await resetDatabase(database);
  ({ authorization: user, userId } = await signInAs(database, 'USER', clock));
  ({ authorization: other, userId: otherId } = await signInAs(database, 'USER', clock));
  admin = (await signInAs(database, 'ADMIN', clock)).authorization;
});
afterAll(() => database.$disconnect());

interface BookingBody {
  id: string;
  eventId: string;
  tickets: number;
  pricePerTicketInPaise: number;
  totalPriceInPaise: number;
  status: string;
  bookedAt: string;
  cancelledAt: string | null;
  event?: { id: string; name: string; code: string; venue: string; startsAt: string };
}
const bookingOf = (response: request.Response) =>
  (response.body as { booking: BookingBody }).booking;
const errorCode = (response: request.Response) =>
  (response.body as { error?: { code: string } }).error?.code;

const book = (eventId: string, body: object, authorization = user) =>
  request(app).post(`/api/events/${eventId}/book`).set('Authorization', authorization).send(body);
const cancel = (bookingId: string, authorization = user) =>
  request(app).post(`/api/bookings/${bookingId}/cancel`).set('Authorization', authorization);
const myBookings = (authorization = user) =>
  request(app).get('/api/bookings/me').set('Authorization', authorization);

const storedEvent = (overrides: Parameters<typeof eventData>[0] = {}) =>
  database.event.create({ data: eventData(overrides) });
const seatsOf = async (id: string) =>
  (await database.event.findUniqueOrThrow({ where: { id } })).seatsAvailable;
const statuses = (responses: request.Response[]) => responses.map((r) => r.status).sort();

describe('access to the booking endpoints', () => {
  it.each([
    ['post', `/api/events/${MISSING_ID}/book`],
    ['get', '/api/bookings/me'],
    ['post', `/api/bookings/${MISSING_ID}/cancel`],
  ] as const)('requires a token for %s %s', async (method, path) => {
    const response = await request(app)[method](path);

    expect(response.status).toBe(401);
  });
});

describe('POST /api/events/:id/book', () => {
  it('stores the booking with a price snapshot and takes the seats', async () => {
    const event = await storedEvent({ priceInPaise: 75_000, seatsAvailable: 10 });

    const response = await book(event.id, { tickets: 3 });

    expect(response.status).toBe(201);
    expect(bookingOf(response)).toMatchObject({
      eventId: event.id,
      tickets: 3,
      pricePerTicketInPaise: 75_000,
      totalPriceInPaise: 225_000,
      status: 'CONFIRMED',
      bookedAt: NOW.toISOString(),
      cancelledAt: null,
    });
    expect(await seatsOf(event.id)).toBe(7);
    expect(await database.booking.findMany()).toMatchObject([{ userId, tickets: 3 }]);
  });

  it('allows the last seats to be taken, and an admin may book too', async () => {
    const event = await storedEvent({ seatsAvailable: 2 });

    const response = await book(event.id, { tickets: 2 }, admin);

    expect(response.status).toBe(201);
    expect(await seatsOf(event.id)).toBe(0);
  });

  it('reports totals beyond the 32-bit range exactly', async () => {
    const event = await storedEvent({
      priceInPaise: 100_000_000,
      totalCapacity: 1000,
      seatsAvailable: 1000,
    });

    const response = await book(event.id, { tickets: 1000 });

    expect(bookingOf(response).totalPriceInPaise).toBe(100_000_000_000);
  });

  it.each([
    ['zero', { tickets: 0 }],
    ['negative', { tickets: -1 }],
    ['fractional', { tickets: 1.5 }],
    ['text', { tickets: '2' }],
    ['missing', {}],
    ['accompanied by a price', { tickets: 1, pricePerTicketInPaise: 1 }],
  ])('rejects a ticket count that is %s, changing nothing', async (_label, body) => {
    const event = await storedEvent();

    const response = await book(event.id, body);

    expect(response.status).toBe(400);
    expect(await seatsOf(event.id)).toBe(100);
    expect(await database.booking.count()).toBe(0);
  });

  it('rejects more tickets than there are seats, changing nothing', async () => {
    const event = await storedEvent({ seatsAvailable: 2 });

    const response = await book(event.id, { tickets: 3 });

    expect(response.status).toBe(409);
    expect(errorCode(response)).toBe('NOT_ENOUGH_SEATS');
    expect(await seatsOf(event.id)).toBe(2);
    expect(await database.booking.count()).toBe(0);
  });

  it.each([
    ['has started', new Date('2029-05-01T00:00:00Z')],
    ['is starting this instant', NOW],
  ])('rejects an event that %s', async (_label, startsAt) => {
    const event = await storedEvent({ startsAt });

    const response = await book(event.id, { tickets: 1 });

    expect(response.status).toBe(409);
    expect(errorCode(response)).toBe('EVENT_STARTED');
    expect(await seatsOf(event.id)).toBe(100);
  });

  it.each([MISSING_ID, 'not-a-uuid'])('answers 404 for event %s', async (id) => {
    const response = await book(id, { tickets: 1 });

    expect(response.status).toBe(404);
    expect(errorCode(response)).toBe('EVENT_NOT_FOUND');
  });
});

describe('GET /api/bookings/me', () => {
  it('lists only the caller’s bookings, newest first, with their events', async () => {
    const event = await storedEvent({ name: 'Jazz Evening', code: 'JAZZ' });
    const add = (owner: string, bookedAt: string, tickets: number) =>
      database.booking.create({
        data: bookingData(owner, event.id, {
          bookedAt: new Date(bookedAt),
          tickets,
          totalPriceInPaise: BigInt(50_000 * tickets),
        }),
      });
    await add(userId, '2029-01-01T00:00:00Z', 1);
    await add(userId, '2029-02-01T00:00:00Z', 2);
    await add(otherId, '2029-03-01T00:00:00Z', 3);

    const response = await myBookings();

    expect(response.status).toBe(200);
    const { bookings } = response.body as { bookings: BookingBody[] };
    expect(bookings.map((b) => b.tickets)).toEqual([2, 1]);
    expect(bookings[0]?.totalPriceInPaise).toBe(100_000);
    expect(bookings[0]?.event).toMatchObject({
      id: event.id,
      code: 'JAZZ',
      name: 'Jazz Evening',
      venue: 'Main Hall',
      startsAt: '2030-01-01T18:30:00.000Z',
    });
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  const bookTwo = async (eventId: string) => bookingOf(await book(eventId, { tickets: 2 })).id;

  it('marks the booking cancelled and returns its seats', async () => {
    const event = await storedEvent({ seatsAvailable: 10 });
    const id = await bookTwo(event.id);

    const response = await cancel(id);

    expect(response.status).toBe(200);
    expect(bookingOf(response)).toMatchObject({
      status: 'CANCELLED',
      cancelledAt: NOW.toISOString(),
      totalPriceInPaise: 100_000,
    });
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('cannot be done twice', async () => {
    const event = await storedEvent({ seatsAvailable: 10 });
    const id = await bookTwo(event.id);
    await cancel(id);

    const response = await cancel(id);

    expect(response.status).toBe(409);
    expect(errorCode(response)).toBe('ALREADY_CANCELLED');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it.each([
    ['another user', () => other],
    ['an admin', () => admin],
  ])('is refused to %s', async (_label, who) => {
    const event = await storedEvent({ seatsAvailable: 10 });
    const id = await bookTwo(event.id);

    const response = await cancel(id, who());

    expect(response.status).toBe(403);
    expect(await seatsOf(event.id)).toBe(8);
  });

  it('is refused once the event has started', async () => {
    const event = await storedEvent({ startsAt: NOW, seatsAvailable: 8 });
    const booking = await database.booking.create({ data: bookingData(userId, event.id) });

    const response = await cancel(booking.id);

    expect(response.status).toBe(409);
    expect(errorCode(response)).toBe('EVENT_STARTED');
    expect(await seatsOf(event.id)).toBe(8);
  });

  it.each([MISSING_ID, 'not-a-uuid'])('answers 404 for booking %s', async (id) => {
    const response = await cancel(id);

    expect(response.status).toBe(404);
    expect(errorCode(response)).toBe('BOOKING_NOT_FOUND');
  });
});

describe('concurrency', () => {
  it('never oversells when many book at once', async () => {
    const event = await storedEvent({ totalCapacity: 5, seatsAvailable: 5 });

    const responses = await Promise.all(
      Array.from({ length: 12 }, () => book(event.id, { tickets: 1 })),
    );

    expect(statuses(responses)).toEqual([
      ...Array<number>(5).fill(201),
      ...Array<number>(7).fill(409),
    ]);
    expect(await seatsOf(event.id)).toBe(0);
    expect(await database.booking.count()).toBe(5);
  });

  it('returns the seats only once when cancellations arrive together', async () => {
    const event = await storedEvent({ seatsAvailable: 10 });
    const { id } = bookingOf(await book(event.id, { tickets: 4 }));

    const responses = await Promise.all(Array.from({ length: 6 }, () => cancel(id)));

    expect(statuses(responses)).toEqual([200, 409, 409, 409, 409, 409]);
    expect(await seatsOf(event.id)).toBe(10);
  });

  /**
   * Holds the event's row lock while a request is sent, applies a change under that lock, then
   * commits. A request that respects the lock must wait and then act on the changed data.
   */
  async function sendWhileEventIsLocked(
    eventId: string,
    send: () => request.Test,
    change: (transaction: Parameters<Parameters<PrismaClient['$transaction']>[0]>[0]) => unknown,
  ): Promise<request.Response> {
    let pending: Promise<request.Response> | undefined;
    let finishedEarly = false;
    await database.$transaction(async (transaction) => {
      await transaction.$queryRaw`SELECT id FROM events WHERE id = ${eventId}::uuid FOR UPDATE`;
      pending = send().then((response) => {
        finishedEarly = true;
        return response;
      });
      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(finishedEarly, 'the request should wait for the lock').toBe(false);
      await change(transaction);
    });
    return pending!;
  }

  it('charges the price in force once a concurrent price change has committed', async () => {
    const event = await storedEvent({ priceInPaise: 50_000 });

    const response = await sendWhileEventIsLocked(
      event.id,
      () => book(event.id, { tickets: 2 }),
      (tx) => tx.event.update({ where: { id: event.id }, data: { priceInPaise: 60_000 } }),
    );

    expect(bookingOf(response).totalPriceInPaise).toBe(120_000);
  });

  it('refuses a booking when the event is concurrently moved into the past', async () => {
    const event = await storedEvent();

    const response = await sendWhileEventIsLocked(
      event.id,
      () => book(event.id, { tickets: 1 }),
      (tx) => tx.event.update({ where: { id: event.id }, data: { startsAt: NOW } }),
    );

    expect(errorCode(response)).toBe('EVENT_STARTED');
  });

  it('refuses a date change when a booking lands first', async () => {
    const event = await storedEvent();
    const newDetails = {
      code: event.code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      startsAt: '2030-04-01T00:00:00Z',
      priceInPaise: event.priceInPaise,
    };

    const response = await sendWhileEventIsLocked(
      event.id,
      () =>
        request(app).put(`/api/events/${event.id}`).set('Authorization', admin).send(newDetails),
      (tx) => tx.booking.create({ data: bookingData(userId, event.id) }),
    );

    expect(errorCode(response)).toBe('EVENT_HAS_BOOKINGS');
  });
});
