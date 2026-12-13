import type { EventRecord } from '../events/event.js';
import type { BookingRecord, BookingWithEvent } from './booking.js';

export type NewBooking = Pick<
  BookingRecord,
  'userId' | 'tickets' | 'pricePerTicketInPaise' | 'totalPriceInPaise' | 'bookedAt'
>;

/**
 * An event held under a row lock, with the operations that move its seats. Every change to a
 * booking goes through this lock, so bookings cannot change underneath the holder either.
 */
export interface EventForBooking {
  readonly event: EventRecord;
  findBooking(id: string): Promise<BookingRecord | null>;
  /** Records the booking and takes its seats. */
  addBooking(booking: NewBooking): Promise<BookingRecord>;
  /** Marks the booking cancelled and returns its seats. */
  cancelBooking(booking: BookingRecord, cancelledAt: Date): Promise<BookingRecord>;
}

export interface BookingRepository {
  findById(id: string): Promise<BookingRecord | null>;

  /** A user's bookings, newest first. */
  findByUser(userId: string): Promise<BookingWithEvent[]>;

  /**
   * Runs the work in one transaction with the event locked.
   * @throws EventNotFoundError if there is no such event.
   */
  withLockedEvent<T>(eventId: string, work: (locked: EventForBooking) => Promise<T>): Promise<T>;
}
