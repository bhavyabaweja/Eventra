import { z } from 'zod';
import { EVENT_CATEGORIES, MAX_CAPACITY, MAX_PRICE_IN_PAISE } from './event.js';

const text = (max: number) => z.string().trim().min(1).max(max);
/** An ISO 8601 instant. The time zone is required, so a time can never be misread. */
const instant = z.iso.datetime({ offset: true }).transform((value) => new Date(value));
/** A whole number given in a query string. */
const queryNumber = z
  .string()
  .regex(/^\d{1,9}$/, 'Must be a whole number')
  .transform(Number);

const details = {
  // Upper-cased before the length check, so it is checked as it will be stored
  code: z.string().trim().toUpperCase().min(1).max(50),
  name: text(200),
  venue: text(200),
  category: z.enum(EVENT_CATEGORIES),
  startsAt: instant,
  priceInPaise: z.number().int().min(0).max(MAX_PRICE_IN_PAISE),
};

export const createEventSchema = z.strictObject({
  ...details,
  totalCapacity: z.number().int().min(1).max(MAX_CAPACITY),
});

/** A full replacement of the details. Strict, so capacity and seats cannot be changed here. */
export const updateEventSchema = z.strictObject(details);

export const addSeatsSchema = z.strictObject({
  seats: z.number().int().min(1).max(MAX_CAPACITY),
});

export const searchEventsSchema = z
  .strictObject({
    name: text(200).optional(),
    venue: text(200).optional(),
    category: z.enum(EVENT_CATEGORIES).optional(),
    from: instant.optional(),
    to: instant.optional(),
    minPrice: queryNumber.optional(),
    maxPrice: queryNumber.optional(),
  })
  .refine(({ from, to }) => !from || !to || from <= to, {
    path: ['to'],
    message: 'Must not be before "from"',
  })
  .refine(
    ({ minPrice, maxPrice }) =>
      minPrice === undefined || maxPrice === undefined || minPrice <= maxPrice,
    { path: ['maxPrice'], message: 'Must not be below "minPrice"' },
  );
