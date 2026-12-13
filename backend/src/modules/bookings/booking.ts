import type { EventRecord } from '../events/event.js';

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface BookingRecord {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  /** The price when the booking was made; later price changes do not touch it. */
  pricePerTicketInPaise: number;
  totalPriceInPaise: number;
  status: BookingStatus;
  bookedAt: Date;
  cancelledAt: Date | null;
}

export type BookedEvent = Pick<
  EventRecord,
  'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt'
>;

export interface BookingWithEvent extends BookingRecord {
  event: BookedEvent;
}
