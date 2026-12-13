export const EVENT_CATEGORIES = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export const MAX_PRICE_IN_PAISE = 100_000_000;
export const MAX_CAPACITY = 1_000_000;

/** The parts of an event an admin edits. Seats are managed separately. */
export interface EventDetails {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  priceInPaise: number;
}

export interface EventRecord extends EventDetails {
  id: string;
  totalCapacity: number;
  seatsAvailable: number;
  createdAt: Date;
  updatedAt: Date;
}

/** Search criteria. All are optional and combine with AND. */
export interface EventFilters {
  name?: string | undefined;
  venue?: string | undefined;
  category?: EventCategory | undefined;
  from?: Date | undefined;
  to?: Date | undefined;
  minPrice?: number | undefined;
  maxPrice?: number | undefined;
}
