import { ConflictError, ForbiddenError, NotFoundError } from '../../shared/errors.js';

export class BookingNotFoundError extends NotFoundError {
  constructor() {
    super('BOOKING_NOT_FOUND', 'Booking not found');
  }
}

export class NotBookingOwnerError extends ForbiddenError {
  constructor() {
    super('NOT_BOOKING_OWNER', 'Only the person who made a booking can cancel it');
  }
}

export class EventStartedError extends ConflictError {
  constructor() {
    super('EVENT_STARTED', 'This event has already started');
  }
}

export class NotEnoughSeatsError extends ConflictError {
  constructor(seatsAvailable: number) {
    super('NOT_ENOUGH_SEATS', `Only ${seatsAvailable} seats are available`);
  }
}

export class AlreadyCancelledError extends ConflictError {
  constructor() {
    super('ALREADY_CANCELLED', 'This booking has already been cancelled');
  }
}
