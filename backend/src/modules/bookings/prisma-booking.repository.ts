import type { Booking } from '../../generated/prisma/client.js';
import type { PrismaClient } from '../../shared/database.js';
import { toSafeNumber } from '../../shared/safe-number.js';
import { LOCKING_TRANSACTION_OPTIONS, lockEvent } from '../events/lock-event.js';
import type { BookingRecord, BookingWithEvent } from './booking.js';
import type { BookingRepository, EventForBooking } from './booking.repository.js';

/** The total is a BIGINT in the database, which JSON cannot serialise. */
const toRecord = (booking: Booking): BookingRecord => ({
  ...booking,
  totalPriceInPaise: toSafeNumber(booking.totalPriceInPaise),
});

export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly database: PrismaClient) {}

  async findById(id: string): Promise<BookingRecord | null> {
    const booking = await this.database.booking.findUnique({ where: { id } });
    return booking && toRecord(booking);
  }

  async findByUser(userId: string): Promise<BookingWithEvent[]> {
    const bookings = await this.database.booking.findMany({
      where: { userId },
      orderBy: [{ bookedAt: 'desc' }, { id: 'desc' }],
      include: {
        event: {
          select: {
            id: true,
            code: true,
            name: true,
            venue: true,
            category: true,
            startsAt: true,
          },
        },
      },
    });
    return bookings.map(({ event, ...booking }) => ({ ...toRecord(booking), event }));
  }

  withLockedEvent<T>(eventId: string, work: (locked: EventForBooking) => Promise<T>): Promise<T> {
    return this.database.$transaction(async (transaction) => {
      const event = await lockEvent(transaction, eventId);
      return work({
        event,
        findBooking: async (id) => {
          const booking = await transaction.booking.findUnique({ where: { id } });
          return booking && toRecord(booking);
        },
        addBooking: async (booking) => {
          await transaction.event.update({
            where: { id: eventId },
            data: { seatsAvailable: { decrement: booking.tickets } },
          });
          return toRecord(
            await transaction.booking.create({
              data: {
                ...booking,
                eventId,
                totalPriceInPaise: BigInt(booking.totalPriceInPaise),
              },
            }),
          );
        },
        cancelBooking: async (booking, cancelledAt) => {
          await transaction.event.update({
            where: { id: eventId },
            data: { seatsAvailable: { increment: booking.tickets } },
          });
          return toRecord(
            await transaction.booking.update({
              where: { id: booking.id },
              data: { status: 'CANCELLED', cancelledAt },
            }),
          );
        },
      });
    }, LOCKING_TRANSACTION_OPTIONS);
  }
}
