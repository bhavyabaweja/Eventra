import type { Clock } from '../../shared/clock.js';
import {
  AlreadyCancelledError,
  BookingNotFoundError,
  EventStartedError,
  NotBookingOwnerError,
  NotEnoughSeatsError,
} from './booking.errors.js';
import type { BookingRecord, BookingWithEvent } from './booking.js';
import type { BookingRepository } from './booking.repository.js';

export interface BookingServiceDependencies {
  bookings: BookingRepository;
  clock: Clock;
}

/** Booking use cases and their business rules. Knows nothing about HTTP. */
export class BookingService {
  constructor(private readonly dependencies: BookingServiceDependencies) {}

  book(userId: string, eventId: string, tickets: number): Promise<BookingRecord> {
    return this.dependencies.bookings.withLockedEvent(eventId, async (locked) => {
      // Read the time only once the lock is held: waiting for it can take us past the start
      const now = this.dependencies.clock.now();
      const { startsAt, seatsAvailable, priceInPaise } = locked.event;
      if (startsAt <= now) {
        throw new EventStartedError();
      }
      if (tickets > seatsAvailable) {
        throw new NotEnoughSeatsError(seatsAvailable);
      }
      return locked.addBooking({
        userId,
        tickets,
        pricePerTicketInPaise: priceInPaise,
        totalPriceInPaise: priceInPaise * tickets,
        bookedAt: now,
      });
    });
  }

  findByUser(userId: string): Promise<BookingWithEvent[]> {
    return this.dependencies.bookings.findByUser(userId);
  }

  async cancel(userId: string, bookingId: string): Promise<BookingRecord> {
    // A first read to learn which event to lock. Owner and event of a booking never change.
    const found = await this.dependencies.bookings.findById(bookingId);
    if (!found) {
      throw new BookingNotFoundError();
    }
    if (found.userId !== userId) {
      throw new NotBookingOwnerError();
    }

    return this.dependencies.bookings.withLockedEvent(found.eventId, async (locked) => {
      // Read again under the lock, because the status may have changed while we waited
      const booking = await locked.findBooking(bookingId);
      if (!booking) {
        throw new BookingNotFoundError();
      }
      if (booking.status === 'CANCELLED') {
        throw new AlreadyCancelledError();
      }
      const now = this.dependencies.clock.now();
      if (locked.event.startsAt <= now) {
        throw new EventStartedError();
      }
      return locked.cancelBooking(booking, now);
    });
  }
}
