import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type { Clock } from '../../src/shared/clock.js';
import { createPrismaClient } from '../../src/shared/database.js';
import { signInAs } from '../support/auth.js';
import { bookingData, eventData } from '../support/factories.js';
import { createTestApp } from '../support/test-app.js';
import { getTestDatabaseUrl, resetDatabase } from '../support/test-database.js';

const database = createPrismaClient(getTestDatabaseUrl());
const NOW = new Date('2029-06-01T12:00:00.000Z');
const clock: Clock = { now: () => NOW };
const app = createTestApp(database, { clock });
const MISSING_ID = '99999999-9999-4999-8999-999999999999';

let admin: string;
let user: string;
let userId: string;

beforeEach(async () => {
  await resetDatabase(database);
  admin = (await signInAs(database, 'ADMIN', clock)).authorization;
  ({ authorization: user, userId } = await signInAs(database, 'USER', clock));
});
afterAll(() => database.$disconnect());

interface EventBody {
  id: string;
  code: string;
  name: string;
  startsAt: string;
  priceInPaise: number;
  totalCapacity: number;
  seatsAvailable: number;
}
const eventOf = (response: request.Response) => (response.body as { event: EventBody }).event;
const namesOf = (response: request.Response) =>
  (response.body as { events: EventBody[] }).events.map((event) => event.name);
const errorCode = (response: request.Response) =>
  (response.body as { error?: { code: string } }).error?.code;
const errorFields = (response: request.Response) =>
  (response.body as { error: { details: { field: string }[] } }).error.details.map((d) => d.field);

const newEvent = {
  code: 'rock-01',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'CONCERT',
  startsAt: '2030-03-10T19:00:00+05:30',
  priceInPaise: 150_000,
  totalCapacity: 200,
};
const update = {
  code: 'ROCK-01',
  name: 'Rock Night II',
  venue: 'Open Grounds',
  category: 'CONCERT',
  startsAt: '2030-03-10T13:30:00.000Z',
  priceInPaise: 175_000,
};

const createEvent = (body: object, authorization = admin) =>
  request(app).post('/api/events').set('Authorization', authorization).send(body);
const putEvent = (id: string, body: object, authorization = admin) =>
  request(app).put(`/api/events/${id}`).set('Authorization', authorization).send(body);
const deleteEvent = (id: string, authorization = admin) =>
  request(app).delete(`/api/events/${id}`).set('Authorization', authorization);
const addSeats = (id: string, body: object, authorization = admin) =>
  request(app).post(`/api/events/${id}/add-seats`).set('Authorization', authorization).send(body);
const listEvents = (path = '/api/events') => request(app).get(path).set('Authorization', user);

const storedEvent = (overrides: Parameters<typeof eventData>[0] = {}) =>
  database.event.create({ data: eventData(overrides) });
const bookingFor = (eventId: string, overrides: Parameters<typeof bookingData>[2] = {}) =>
  database.booking.create({ data: bookingData(userId, eventId, overrides) });

describe('access to the event endpoints', () => {
  it.each([
    ['get', '/api/events'],
    ['get', '/api/events/search'],
    ['post', '/api/events'],
    ['put', `/api/events/${MISSING_ID}`],
    ['delete', `/api/events/${MISSING_ID}`],
    ['post', `/api/events/${MISSING_ID}/add-seats`],
  ] as const)('requires a token for %s %s', async (method, path) => {
    const response = await request(app)[method](path);

    expect(response.status).toBe(401);
  });

  it('refuses every write to a regular user with 403 and changes nothing', async () => {
    const event = await storedEvent();

    const responses = [
      await createEvent(newEvent, user),
      await putEvent(event.id, update, user),
      await deleteEvent(event.id, user),
      await addSeats(event.id, { seats: 5 }, user),
    ];

    expect(responses.map((r) => r.status)).toEqual([403, 403, 403, 403]);
    expect(await database.event.findMany()).toEqual([event]);
  });
});

describe('POST /api/events', () => {
  it('creates an event with all seats available and a normalised code', async () => {
    const response = await createEvent(newEvent);

    expect(response.status).toBe(201);
    expect(eventOf(response)).toMatchObject({
      code: 'ROCK-01',
      name: 'Rock Night',
      venue: 'City Arena',
      category: 'CONCERT',
      startsAt: '2030-03-10T13:30:00.000Z',
      priceInPaise: 150_000,
      totalCapacity: 200,
      seatsAvailable: 200,
    });
    expect(await database.event.count()).toBe(1);
  });

  it('rejects a duplicate code, in any letter case, with 409', async () => {
    await createEvent(newEvent);

    const response = await createEvent({ ...newEvent, code: 'ROCK-01', name: 'Copy' });

    expect(response.status).toBe(409);
    expect(errorCode(response)).toBe('EVENT_CODE_TAKEN');
    expect(await database.event.count()).toBe(1);
  });

  it.each([
    ['an empty code', { code: '  ' }, 'code'],
    ['an unknown category', { category: 'CIRCUS' }, 'category'],
    ['a date without a time zone', { startsAt: '2030-03-10T19:00:00' }, 'startsAt'],
    ['a date in the past', { startsAt: '2029-05-31T12:00:00Z' }, 'startsAt'],
    ['a date of exactly now', { startsAt: '2029-06-01T12:00:00Z' }, 'startsAt'],
    ['a negative price', { priceInPaise: -1 }, 'priceInPaise'],
    ['a fractional price', { priceInPaise: 10.5 }, 'priceInPaise'],
    ['a price above the limit', { priceInPaise: 100_000_001 }, 'priceInPaise'],
    ['zero capacity', { totalCapacity: 0 }, 'totalCapacity'],
    ['capacity above the limit', { totalCapacity: 1_000_001 }, 'totalCapacity'],
    ['a client-chosen seat count', { seatsAvailable: 5 }, 'seatsAvailable'],
  ])('rejects %s', async (_label, change, field) => {
    const response = await createEvent({ ...newEvent, ...change });

    expect(response.status).toBe(400);
    expect(errorFields(response)).toContain(field);
    expect(await database.event.count()).toBe(0);
  });
});

describe('GET /api/events', () => {
  it('lists only upcoming events, soonest first, including sold-out ones', async () => {
    await storedEvent({ name: 'Later', startsAt: new Date('2030-05-01T00:00:00Z') });
    await storedEvent({ name: 'Past', startsAt: new Date('2029-05-01T00:00:00Z') });
    await storedEvent({ name: 'Starting now', startsAt: NOW });
    await storedEvent({
      name: 'Sold out',
      startsAt: new Date('2029-07-01T00:00:00Z'),
      seatsAvailable: 0,
    });

    const response = await listEvents();

    expect(response.status).toBe(200);
    expect(namesOf(response)).toEqual(['Sold out', 'Later']);
  });
});

describe('GET /api/events/search', () => {
  beforeEach(async () => {
    await storedEvent({
      name: 'Jazz Evening',
      venue: 'Blue Hall',
      category: 'CONCERT',
      startsAt: new Date('2029-07-10T00:00:00Z'),
      priceInPaise: 50_000,
    });
    await storedEvent({
      name: 'Tech Summit',
      venue: 'Expo Centre',
      category: 'CONFERENCE',
      startsAt: new Date('2029-08-10T00:00:00Z'),
      priceInPaise: 250_000,
    });
    await storedEvent({
      name: '100% Jazz',
      venue: 'Expo Centre',
      category: 'CONCERT',
      startsAt: new Date('2029-09-10T00:00:00Z'),
      priceInPaise: 90_000,
    });
    await storedEvent({ name: 'Old Jazz', startsAt: new Date('2029-01-01T00:00:00Z') });
  });

  it.each([
    ['name, ignoring case', 'name=jazz', ['Jazz Evening', '100% Jazz']],
    ['venue', 'venue=expo', ['Tech Summit', '100% Jazz']],
    ['category', 'category=CONFERENCE', ['Tech Summit']],
    [
      'date range, inclusive',
      'from=2029-08-10T00:00:00Z&to=2029-09-10T00:00:00Z',
      ['Tech Summit', '100% Jazz'],
    ],
    ['price range, inclusive', 'minPrice=50000&maxPrice=90000', ['Jazz Evening', '100% Jazz']],
    ['several filters together', 'name=jazz&venue=expo&maxPrice=100000', ['100% Jazz']],
    ['a percent sign taken literally', 'name=%25', ['100% Jazz']],
    ['an underscore taken literally', 'name=_', []],
    ['nothing, returning all upcoming', '', ['Jazz Evening', 'Tech Summit', '100% Jazz']],
  ])('filters by %s', async (_label, query, expected) => {
    const response = await listEvents(`/api/events/search?${query}`);

    expect(response.status).toBe(200);
    expect(namesOf(response)).toEqual(expected);
  });

  it.each([
    ['an unknown category', 'category=CIRCUS'],
    ['a non-numeric price', 'minPrice=cheap'],
    ['a reversed price range', 'minPrice=10&maxPrice=5'],
    ['a reversed date range', 'from=2030-01-02T00:00:00Z&to=2030-01-01T00:00:00Z'],
    ['an unknown filter', 'colour=red'],
    ['a repeated filter', 'name=a&name=b'],
  ])('rejects %s with 400', async (_label, query) => {
    const response = await listEvents(`/api/events/search?${query}`);

    expect(response.status).toBe(400);
  });
});

describe('PUT /api/events/:id', () => {
  const startsAt = new Date(update.startsAt);

  it('updates the details and leaves the seats alone', async () => {
    const event = await storedEvent({ totalCapacity: 80, seatsAvailable: 70 });

    const response = await putEvent(event.id, update);

    expect(response.status).toBe(200);
    expect(eventOf(response)).toMatchObject({
      id: event.id,
      name: 'Rock Night II',
      priceInPaise: 175_000,
      totalCapacity: 80,
      seatsAvailable: 70,
    });
  });

  it('rejects another event’s code with 409', async () => {
    await storedEvent({ code: 'TAKEN' });
    const event = await storedEvent();

    const response = await putEvent(event.id, { ...update, code: 'taken' });

    expect(response.status).toBe(409);
    expect(errorCode(response)).toBe('EVENT_CODE_TAKEN');
  });

  it.each(['totalCapacity', 'seatsAvailable'])('does not let %s be changed', async (field) => {
    const event = await storedEvent();

    const response = await putEvent(event.id, { ...update, [field]: 1 });

    expect(response.status).toBe(400);
    expect(errorFields(response)).toContain(field);
  });

  it('keeps existing booking totals when the price changes', async () => {
    const event = await storedEvent({ startsAt });
    const booking = await bookingFor(event.id);

    const response = await putEvent(event.id, update);

    expect(response.status).toBe(200);
    expect(await database.booking.findUnique({ where: { id: booking.id } })).toEqual(booking);
  });

  it('refuses to move the date of an event with a confirmed booking', async () => {
    const event = await storedEvent({ startsAt });
    await bookingFor(event.id);

    const response = await putEvent(event.id, { ...update, startsAt: '2030-04-01T00:00:00Z' });

    expect(response.status).toBe(409);
    expect(errorCode(response)).toBe('EVENT_HAS_BOOKINGS');
    expect((await database.event.findUniqueOrThrow({ where: { id: event.id } })).startsAt).toEqual(
      startsAt,
    );
  });

  it('allows the date to move when every booking is cancelled', async () => {
    const event = await storedEvent({ startsAt });
    await bookingFor(event.id, { status: 'CANCELLED', cancelledAt: NOW });

    const response = await putEvent(event.id, { ...update, startsAt: '2030-04-01T00:00:00Z' });

    expect(response.status).toBe(200);
  });

  it('refuses to move an event into the past', async () => {
    const event = await storedEvent();

    const response = await putEvent(event.id, { ...update, startsAt: '2029-01-01T00:00:00Z' });

    expect(response.status).toBe(400);
    expect(errorFields(response)).toContain('startsAt');
  });

  it('still allows other details of a past event to be corrected', async () => {
    const past = new Date('2029-01-01T00:00:00Z');
    const event = await storedEvent({ startsAt: past });

    const response = await putEvent(event.id, { ...update, startsAt: past.toISOString() });

    expect(response.status).toBe(200);
  });

  it.each([MISSING_ID, 'not-a-uuid'])('answers 404 for %s', async (id) => {
    const response = await putEvent(id, update);

    expect(response.status).toBe(404);
    expect(errorCode(response)).toBe('EVENT_NOT_FOUND');
  });
});

describe('DELETE /api/events/:id', () => {
  it('deletes an event without bookings', async () => {
    const event = await storedEvent();

    const response = await deleteEvent(event.id);

    expect(response.status).toBe(204);
    expect(await database.event.count()).toBe(0);
  });

  it.each([
    ['confirmed', {}],
    ['cancelled', { status: 'CANCELLED' as const, cancelledAt: NOW }],
  ])('refuses with 409 when there is a %s booking', async (_label, booking) => {
    const event = await storedEvent();
    await bookingFor(event.id, booking);

    const response = await deleteEvent(event.id);

    expect(response.status).toBe(409);
    expect(errorCode(response)).toBe('EVENT_HAS_BOOKINGS');
    expect(await database.event.count()).toBe(1);
  });

  it('answers 404 for an unknown event', async () => {
    const response = await deleteEvent(MISSING_ID);

    expect(response.status).toBe(404);
    expect(errorCode(response)).toBe('EVENT_NOT_FOUND');
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('raises both the capacity and the seats available', async () => {
    const event = await storedEvent({ totalCapacity: 100, seatsAvailable: 10 });

    const response = await addSeats(event.id, { seats: 50 });

    expect(response.status).toBe(200);
    expect(eventOf(response)).toMatchObject({ totalCapacity: 150, seatsAvailable: 60 });
  });

  it('loses no seats when requests arrive at the same time', async () => {
    const event = await storedEvent({ totalCapacity: 100, seatsAvailable: 100 });

    await Promise.all(Array.from({ length: 8 }, () => addSeats(event.id, { seats: 5 })));

    const stored = await database.event.findUniqueOrThrow({ where: { id: event.id } });
    expect([stored.totalCapacity, stored.seatsAvailable]).toEqual([140, 140]);
  });

  it.each([0, -5, 1.5, '5'])('rejects seats = %j', async (seats) => {
    const event = await storedEvent();

    const response = await addSeats(event.id, { seats });

    expect(response.status).toBe(400);
    expect(errorFields(response)).toContain('seats');
  });

  it('refuses to exceed the capacity limit', async () => {
    const event = await storedEvent({ totalCapacity: 999_999, seatsAvailable: 999_999 });

    const response = await addSeats(event.id, { seats: 2 });

    expect(response.status).toBe(409);
    expect(errorCode(response)).toBe('CAPACITY_LIMIT_EXCEEDED');
  });

  it('answers 404 for an unknown event', async () => {
    const response = await addSeats(MISSING_ID, { seats: 1 });

    expect(response.status).toBe(404);
    expect(errorCode(response)).toBe('EVENT_NOT_FOUND');
  });
});
