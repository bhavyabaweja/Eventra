import type { Clock } from '../../shared/clock.js';
import { ValidationError } from '../../shared/errors.js';
import { CapacityLimitExceededError, EventHasBookingsError } from './event.errors.js';
import { MAX_CAPACITY, type EventDetails, type EventFilters, type EventRecord } from './event.js';
import type { EventRepository } from './event.repository.js';

export interface EventServiceDependencies {
  events: EventRepository;
  clock: Clock;
}

/** Event use cases and their business rules. Knows nothing about HTTP. */
export class EventService {
  constructor(private readonly dependencies: EventServiceDependencies) {}

  create(event: EventDetails & { totalCapacity: number }): Promise<EventRecord> {
    this.assertInFuture(event.startsAt);
    return this.dependencies.events.create(event);
  }

  findUpcoming(filters: EventFilters = {}): Promise<EventRecord[]> {
    return this.dependencies.events.findUpcoming(this.dependencies.clock.now(), filters);
  }

  /**
   * Replaces the details. Changing the price never touches existing bookings, which hold their
   * own snapshot. The date is stricter: people booked for that particular date.
   */
  update(id: string, details: EventDetails): Promise<EventRecord> {
    return this.dependencies.events.withLockedEvent(id, async (locked) => {
      if (details.startsAt.getTime() !== locked.event.startsAt.getTime()) {
        this.assertInFuture(details.startsAt);
        if (await locked.hasConfirmedBooking()) {
          throw new EventHasBookingsError(
            'The date cannot be changed while there are confirmed bookings',
          );
        }
      }
      return locked.update(details);
    });
  }

  /** Booking records are kept for history, so an event with any of them cannot be deleted. */
  delete(id: string): Promise<void> {
    return this.dependencies.events.withLockedEvent(id, async (locked) => {
      if (await locked.hasAnyBooking()) {
        throw new EventHasBookingsError('An event with bookings cannot be deleted');
      }
      await locked.delete();
    });
  }

  addSeats(id: string, seats: number): Promise<EventRecord> {
    return this.dependencies.events.withLockedEvent(id, (locked) => {
      const totalCapacity = locked.event.totalCapacity + seats;
      if (totalCapacity > MAX_CAPACITY) {
        throw new CapacityLimitExceededError();
      }
      return locked.update({
        totalCapacity,
        seatsAvailable: locked.event.seatsAvailable + seats,
      });
    });
  }

  private assertInFuture(startsAt: Date): void {
    if (startsAt <= this.dependencies.clock.now()) {
      throw new ValidationError([{ field: 'startsAt', message: 'Must be in the future' }]);
    }
  }
}
