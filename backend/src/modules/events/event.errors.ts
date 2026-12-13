import { ConflictError, NotFoundError } from '../../shared/errors.js';
import { MAX_CAPACITY } from './event.js';

export class EventNotFoundError extends NotFoundError {
  constructor() {
    super('EVENT_NOT_FOUND', 'Event not found');
  }
}

export class EventCodeTakenError extends ConflictError {
  constructor() {
    super('EVENT_CODE_TAKEN', 'An event with this code already exists');
  }
}

export class EventHasBookingsError extends ConflictError {
  constructor(message: string) {
    super('EVENT_HAS_BOOKINGS', message);
  }
}

export class CapacityLimitExceededError extends ConflictError {
  constructor() {
    super('CAPACITY_LIMIT_EXCEEDED', `An event cannot hold more than ${MAX_CAPACITY} seats`);
  }
}
