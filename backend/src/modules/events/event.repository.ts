import type { EventDetails, EventFilters, EventRecord } from './event.js';

export type EventChanges = Partial<
  EventDetails & Pick<EventRecord, 'totalCapacity' | 'seatsAvailable'>
>;

/**
 * An event held under a row lock. Nothing else can book it or change it until the work that
 * received it has finished, so what is checked here is still true when it is written.
 */
export interface LockedEvent {
  readonly event: EventRecord;
  hasAnyBooking(): Promise<boolean>;
  hasConfirmedBooking(): Promise<boolean>;
  /** @throws EventCodeTakenError if the new code belongs to another event. */
  update(changes: EventChanges): Promise<EventRecord>;
  delete(): Promise<void>;
}

export interface EventRepository {
  /**
   * Stores a new event with every seat available.
   * @throws EventCodeTakenError, decided atomically by the database's unique index.
   */
  create(event: EventDetails & { totalCapacity: number }): Promise<EventRecord>;

  /** Events starting after `now` that match the filters, soonest first. */
  findUpcoming(now: Date, filters: EventFilters): Promise<EventRecord[]>;

  /**
   * Runs the work in one transaction with the event locked.
   * @throws EventNotFoundError if there is no such event.
   */
  withLockedEvent<T>(id: string, work: (locked: LockedEvent) => Promise<T>): Promise<T>;
}
