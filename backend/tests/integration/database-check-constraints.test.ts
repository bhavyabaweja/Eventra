import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createPrismaClient } from '../../src/shared/database.js';
import { bookingData, eventData, userData } from '../support/factories.js';
import { getTestDatabaseUrl, resetDatabase } from '../support/test-database.js';

const MAX_PRICE_IN_PAISE = 100_000_000; // ₹10,00,000
const MAX_COUNT = 1_000_000; // seats per event and tickets per booking

const database = createPrismaClient(getTestDatabaseUrl());

beforeEach(() => resetDatabase(database));
afterAll(() => database.$disconnect());

/**
 * Asserts the operation is rejected by one specific, named CHECK constraint, so a test can
 * never pass because of some other failure (typo, foreign key, unique index, ...).
 */
async function expectCheckViolation(operation: Promise<unknown>, constraintName: string) {
  await expect(operation).rejects.toThrow(`violates check constraint "${constraintName}"`);
}

/** Booking data whose total is consistent with its unit price and ticket count. */
function consistentBooking(
  userId: string,
  eventId: string,
  tickets: number,
  pricePerTicketInPaise: number,
) {
  return bookingData(userId, eventId, {
    tickets,
    pricePerTicketInPaise,
    totalPriceInPaise: BigInt(tickets) * BigInt(pricePerTicketInPaise),
  });
}

async function createUserAndEvent() {
  const user = await database.user.create({ data: userData() });
  const event = await database.event.create({ data: eventData() });
  return { user, event };
}

describe('database CHECK constraints', () => {
  describe('users', () => {
    it.each(['Mixed.Case@example.com', ' padded@example.com', 'padded@example.com '])(
      'rejects the non-normalised email %j',
      async (email) => {
        await expectCheckViolation(
          database.user.create({ data: userData({ email }) }),
          'users_email_normalised_check',
        );
      },
    );

    it('accepts a lower-case, trimmed email', async () => {
      await database.user.create({ data: userData({ email: 'fine@example.com' }) });

      expect(await database.user.count()).toBe(1);
    });
  });

  describe('events', () => {
    it.each(['abc-1', ' ABC-1', 'ABC-1 ', ''])(
      'rejects the non-normalised event code %j',
      async (code) => {
        await expectCheckViolation(
          database.event.create({ data: eventData({ code }) }),
          'events_code_normalised_check',
        );
      },
    );

    it.each([-1, MAX_PRICE_IN_PAISE + 1])('rejects a price of %i paise', async (priceInPaise) => {
      await expectCheckViolation(
        database.event.create({ data: eventData({ priceInPaise }) }),
        'events_price_range_check',
      );
    });

    it.each([0, MAX_PRICE_IN_PAISE])('accepts a price of %i paise', async (priceInPaise) => {
      await database.event.create({ data: eventData({ priceInPaise }) });

      expect(await database.event.count()).toBe(1);
    });

    it.each([0, MAX_COUNT + 1])('rejects a total capacity of %i', async (totalCapacity) => {
      await expectCheckViolation(
        database.event.create({
          data: eventData({ totalCapacity, seatsAvailable: totalCapacity }),
        }),
        'events_capacity_range_check',
      );
    });

    it.each([1, MAX_COUNT])('accepts a total capacity of %i', async (totalCapacity) => {
      await database.event.create({ data: eventData({ totalCapacity, seatsAvailable: 0 }) });

      expect(await database.event.count()).toBe(1);
    });

    it('rejects negative seats available', async () => {
      await expectCheckViolation(
        database.event.create({ data: eventData({ totalCapacity: 10, seatsAvailable: -1 }) }),
        'events_seats_within_capacity_check',
      );
    });

    it('rejects seats available above total capacity', async () => {
      await expectCheckViolation(
        database.event.create({ data: eventData({ totalCapacity: 10, seatsAvailable: 11 }) }),
        'events_seats_within_capacity_check',
      );
    });

    it('rejects an update that would oversell the event', async () => {
      const event = await database.event.create({
        data: eventData({ totalCapacity: 10, seatsAvailable: 1 }),
      });

      await expectCheckViolation(
        database.event.update({
          where: { id: event.id },
          data: { seatsAvailable: { decrement: 2 } },
        }),
        'events_seats_within_capacity_check',
      );
      const unchanged = await database.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(unchanged.seatsAvailable).toBe(1);
    });

    it.each([0, 10])('accepts %i seats available out of a capacity of 10', async (seats) => {
      await database.event.create({
        data: eventData({ totalCapacity: 10, seatsAvailable: seats }),
      });

      expect(await database.event.count()).toBe(1);
    });
  });

  describe('bookings', () => {
    it.each([0, MAX_COUNT + 1])('rejects a booking of %i tickets', async (tickets) => {
      const { user, event } = await createUserAndEvent();

      await expectCheckViolation(
        database.booking.create({ data: consistentBooking(user.id, event.id, tickets, 50_000) }),
        'bookings_tickets_range_check',
      );
    });

    it.each([1, MAX_COUNT])('accepts a booking of %i tickets', async (tickets) => {
      const { user, event } = await createUserAndEvent();

      await database.booking.create({
        data: consistentBooking(user.id, event.id, tickets, 50_000),
      });

      expect(await database.booking.count()).toBe(1);
    });

    it.each([-1, MAX_PRICE_IN_PAISE + 1])(
      'rejects a price snapshot of %i paise',
      async (pricePerTicketInPaise) => {
        const { user, event } = await createUserAndEvent();

        await expectCheckViolation(
          database.booking.create({
            data: consistentBooking(user.id, event.id, 2, pricePerTicketInPaise),
          }),
          'bookings_unit_price_range_check',
        );
      },
    );

    it('rejects a total that does not equal price per ticket times tickets', async () => {
      const { user, event } = await createUserAndEvent();

      await expectCheckViolation(
        database.booking.create({
          data: bookingData(user.id, event.id, {
            tickets: 2,
            pricePerTicketInPaise: 50_000,
            totalPriceInPaise: 99_999n,
          }),
        }),
        'bookings_total_matches_unit_price_check',
      );
    });

    it('accepts the largest possible total (maximum price times maximum tickets)', async () => {
      const { user, event } = await createUserAndEvent();

      const booking = await database.booking.create({
        data: consistentBooking(user.id, event.id, MAX_COUNT, MAX_PRICE_IN_PAISE),
      });

      expect(booking.totalPriceInPaise).toBe(100_000_000_000_000n);
    });

    it('rejects a confirmed booking that has a cancellation time', async () => {
      const { user, event } = await createUserAndEvent();

      await expectCheckViolation(
        database.booking.create({
          data: bookingData(user.id, event.id, { status: 'CONFIRMED', cancelledAt: new Date() }),
        }),
        'bookings_cancelled_at_matches_status_check',
      );
    });

    it('rejects a cancelled booking that has no cancellation time', async () => {
      const { user, event } = await createUserAndEvent();

      await expectCheckViolation(
        database.booking.create({
          data: bookingData(user.id, event.id, { status: 'CANCELLED', cancelledAt: null }),
        }),
        'bookings_cancelled_at_matches_status_check',
      );
    });

    it('accepts a cancelled booking that has a cancellation time', async () => {
      const { user, event } = await createUserAndEvent();

      const booking = await database.booking.create({
        data: bookingData(user.id, event.id, { status: 'CANCELLED', cancelledAt: new Date() }),
      });

      expect(booking.status).toBe('CANCELLED');
    });
  });
});
