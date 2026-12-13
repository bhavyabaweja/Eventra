import { Prisma } from '../../generated/prisma/client.js';
import type { PrismaClient } from '../../shared/database.js';
import { EventCodeTakenError } from './event.errors.js';
import type { EventDetails, EventFilters, EventRecord } from './event.js';
import type { EventRepository, LockedEvent } from './event.repository.js';
import { LOCKING_TRANSACTION_OPTIONS, lockEvent } from './lock-event.js';

async function rejectingDuplicateCode<T>(write: Promise<T>): Promise<T> {
  try {
    return await write;
  } catch (error) {
    // P2002 is a unique-constraint violation; the code is the only unique column besides the id
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new EventCodeTakenError();
    }
    throw error;
  }
}

/** A case-insensitive substring match in which %, _ and \ are ordinary characters. */
const containing = (value: string | undefined) =>
  value === undefined
    ? undefined
    : ({ contains: value.replace(/[\\%_]/g, '\\$&'), mode: 'insensitive' } as const);

export class PrismaEventRepository implements EventRepository {
  constructor(private readonly database: PrismaClient) {}

  create(event: EventDetails & { totalCapacity: number }): Promise<EventRecord> {
    return rejectingDuplicateCode(
      this.database.event.create({ data: { ...event, seatsAvailable: event.totalCapacity } }),
    );
  }

  findUpcoming(now: Date, filters: EventFilters): Promise<EventRecord[]> {
    const { name, venue, category, from, to, minPrice, maxPrice } = filters;
    // Undefined conditions are ignored by Prisma
    return this.database.event.findMany({
      where: {
        AND: [{ startsAt: { gt: now } }, { startsAt: { gte: from, lte: to } }],
        name: containing(name),
        venue: containing(venue),
        category,
        priceInPaise: { gte: minPrice, lte: maxPrice },
      },
      orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
    });
  }

  withLockedEvent<T>(id: string, work: (locked: LockedEvent) => Promise<T>): Promise<T> {
    return this.database.$transaction(async (transaction) => {
      const event = await lockEvent(transaction, id);
      return work({
        event,
        hasAnyBooking: async () =>
          (await transaction.booking.count({ where: { eventId: id } })) > 0,
        hasConfirmedBooking: async () =>
          (await transaction.booking.count({ where: { eventId: id, status: 'CONFIRMED' } })) > 0,
        update: (changes) =>
          rejectingDuplicateCode(transaction.event.update({ where: { id }, data: changes })),
        delete: async () => {
          await transaction.event.delete({ where: { id } });
        },
      });
    }, LOCKING_TRANSACTION_OPTIONS);
  }
}
