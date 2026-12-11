import type { Prisma, PrismaClient } from '../../src/generated/prisma/client.js';

let sequence = 0;
const nextSequence = (): number => ++sequence;

/** Valid user data; override only the fields a test cares about. */
export function userData(overrides: Partial<Prisma.UserCreateInput> = {}): Prisma.UserCreateInput {
  const n = nextSequence();
  return {
    email: `user${n}@example.com`,
    passwordHash: 'hashed-password',
    name: `User ${n}`,
    ...overrides,
  };
}

/** Valid event data for an event starting in 2030; override only what a test cares about. */
export function eventData(
  overrides: Partial<Prisma.EventCreateInput> = {},
): Prisma.EventCreateInput {
  const n = nextSequence();
  return {
    code: `EVT-${n}`,
    name: `Event ${n}`,
    venue: 'Main Hall',
    category: 'CONCERT',
    startsAt: new Date('2030-01-01T18:30:00.000Z'),
    priceInPaise: 50_000,
    totalCapacity: 100,
    seatsAvailable: 100,
    ...overrides,
  };
}

/** Valid booking data (2 tickets at ₹500.00) for the given user and event ids. */
export function bookingData(
  userId: string,
  eventId: string,
  overrides: Partial<Prisma.BookingUncheckedCreateInput> = {},
): Prisma.BookingUncheckedCreateInput {
  return {
    userId,
    eventId,
    tickets: 2,
    pricePerTicketInPaise: 50_000,
    totalPriceInPaise: 100_000n,
    ...overrides,
  };
}

/** Creates a user, an event and a confirmed booking linking them. */
export async function createBooking(database: PrismaClient) {
  const user = await database.user.create({ data: userData() });
  const event = await database.event.create({ data: eventData() });
  const booking = await database.booking.create({ data: bookingData(user.id, event.id) });
  return { user, event, booking };
}
