import type { Prisma } from '../../generated/prisma/client.js';
import { EventNotFoundError } from './event.errors.js';
import type { EventRecord } from './event.js';

/** Generous enough for a queue of requests for the same popular event to drain. */
export const LOCKING_TRANSACTION_OPTIONS = { maxWait: 10_000, timeout: 10_000 };

/**
 * Locks an event row until the transaction ends and returns its current state. Every operation
 * that depends on seats, price or start time takes this lock first, always before touching a
 * booking, so two operations can neither act on stale data nor deadlock each other.
 */
export async function lockEvent(
  transaction: Prisma.TransactionClient,
  id: string,
): Promise<EventRecord> {
  await transaction.$queryRaw`SELECT id FROM events WHERE id = ${id}::uuid FOR UPDATE`;
  // Read after the lock, so changes committed while we waited are visible
  const event = await transaction.event.findUnique({ where: { id } });
  if (!event) {
    throw new EventNotFoundError();
  }
  return event;
}
