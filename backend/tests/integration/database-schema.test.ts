import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createPrismaClient } from '../../src/shared/database.js';
import { createBooking, eventData, userData } from '../support/factories.js';
import { getTestDatabaseUrl, resetDatabase } from '../support/test-database.js';

const database = createPrismaClient(getTestDatabaseUrl());

beforeEach(() => resetDatabase(database));
afterAll(() => database.$disconnect());

/** Prisma error code of a failed promise, e.g. P2002 (unique) or P2003 (foreign key). */
async function errorCodeOf(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return (error as { code?: unknown }).code;
  }
  return undefined;
}

describe('database schema', () => {
  describe('uniqueness', () => {
    it('rejects two users with the same email', async () => {
      await database.user.create({ data: userData({ email: 'same@example.com' }) });

      const code = await errorCodeOf(
        database.user.create({ data: userData({ email: 'same@example.com' }) }),
      );

      expect(code).toBe('P2002');
    });

    it('rejects two events with the same event code', async () => {
      await database.event.create({ data: eventData({ code: 'SAME-1' }) });

      const code = await errorCodeOf(
        database.event.create({ data: eventData({ code: 'SAME-1' }) }),
      );

      expect(code).toBe('P2002');
    });
  });

  describe('relationships', () => {
    it('refuses to delete an event that has booking records', async () => {
      const { event } = await createBooking(database);

      const code = await errorCodeOf(database.event.delete({ where: { id: event.id } }));

      expect(code).toBe('P2003');
      expect(await database.event.count({ where: { id: event.id } })).toBe(1);
    });

    it('refuses to delete a user that has booking records', async () => {
      const { user } = await createBooking(database);

      const code = await errorCodeOf(database.user.delete({ where: { id: user.id } }));

      expect(code).toBe('P2003');
    });

    it('deletes an event that has no bookings', async () => {
      const event = await database.event.create({ data: eventData() });

      await database.event.delete({ where: { id: event.id } });

      expect(await database.event.count()).toBe(0);
    });
  });

  describe('defaults', () => {
    it('gives new users the USER role', async () => {
      const user = await database.user.create({ data: userData() });

      expect(user.role).toBe('USER');
    });

    it('gives new bookings a CONFIRMED status, a booking time and no cancellation time', async () => {
      const { booking } = await createBooking(database);

      expect(booking.status).toBe('CONFIRMED');
      expect(booking.bookedAt).toBeInstanceOf(Date);
      expect(booking.cancelledAt).toBeNull();
    });
  });

  describe('timestamps and money', () => {
    it('stores every timestamp column as timestamptz', async () => {
      const columns = await database.$queryRaw<
        { table_name: string; column_name: string; data_type: string }[]
      >`
        SELECT table_name, column_name, data_type
        FROM information_schema.columns
        WHERE table_schema = 'public' AND column_name IN ('created_at', 'updated_at', 'starts_at', 'booked_at', 'cancelled_at')`;

      expect(columns).toHaveLength(6);
      for (const column of columns) {
        expect(column.data_type, `${column.table_name}.${column.column_name}`).toBe(
          'timestamp with time zone',
        );
      }
    });

    it('round-trips an event start time as the same UTC instant', async () => {
      const startsAt = new Date('2030-06-15T04:30:00.000Z');

      const event = await database.event.create({ data: eventData({ startsAt }) });
      const stored = await database.event.findUniqueOrThrow({ where: { id: event.id } });

      expect(stored.startsAt.toISOString()).toBe('2030-06-15T04:30:00.000Z');
    });

    it('stores a booking total beyond the 32-bit integer range', async () => {
      const user = await database.user.create({ data: userData() });
      const event = await database.event.create({ data: eventData() });
      const total = 100_000_000n * 1_000_000n; // largest price times largest ticket count

      const booking = await database.booking.create({
        data: {
          userId: user.id,
          eventId: event.id,
          tickets: 1_000_000,
          pricePerTicketInPaise: 100_000_000,
          totalPriceInPaise: total,
        },
      });

      expect(booking.totalPriceInPaise).toBe(total);
    });
  });
});
