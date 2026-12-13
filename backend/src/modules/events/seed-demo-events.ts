import { EventCodeTakenError } from './event.errors.js';
import type { EventCategory } from './event.js';
import type { EventRepository } from './event.repository.js';

interface DemoEvent {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  inDays: number;
  rupees: number;
  capacity: number;
  /** Set to show a nearly full or sold-out event; otherwise every seat is free. */
  seatsLeft?: number;
}

// prettier-ignore
const DEMO_EVENTS: DemoEvent[] = [
  { code: 'DEMO-MONSOON', name: 'Monsoon Sessions Live', venue: 'Jio World Garden, Mumbai', category: 'CONCERT', inDays: 63, rupees: 2499, capacity: 1200 },
  { code: 'DEMO-JAZZ', name: 'Midnight Jazz Quartet', venue: 'The Piano Man, New Delhi', category: 'CONCERT', inDays: 98, rupees: 1200, capacity: 90, seatsLeft: 6 },
  { code: 'DEMO-DEVSUMMIT', name: 'Craft Developer Summit', venue: 'NIMHANS Convention Centre, Bengaluru', category: 'CONFERENCE', inDays: 147, rupees: 3500, capacity: 600 },
  { code: 'DEMO-DESIGN', name: 'Design Matters India', venue: 'T-Hub, Hyderabad', category: 'CONFERENCE', inDays: 238, rupees: 1800, capacity: 350 },
  { code: 'DEMO-MARATHON', name: 'Coastal City Marathon', venue: 'Marine Drive, Mumbai', category: 'SPORTS', inDays: 189, rupees: 900, capacity: 5000 },
  { code: 'DEMO-HOOPS', name: 'Pro Basketball Finals', venue: 'Kanteerava Indoor Stadium, Bengaluru', category: 'SPORTS', inDays: 126, rupees: 750, capacity: 4000, seatsLeft: 0 },
  { code: 'DEMO-TEMPEST', name: 'The Tempest, Reimagined', venue: 'Prithvi Theatre, Mumbai', category: 'THEATRE', inDays: 84, rupees: 600, capacity: 200 },
  { code: 'DEMO-KATHAK', name: 'Stories in Motion', venue: 'Kamani Auditorium, New Delhi', category: 'THEATRE', inDays: 315, rupees: 850, capacity: 630 },
];

const DAY = 24 * 60 * 60 * 1000;
/** 19:00 in India, so demo events start at a believable hour. */
const EVENING_UTC = { hours: 13, minutes: 30 };

/**
 * Adds sample events for development and demos, dated two to ten months after `now`.
 * Events whose code already exists are left alone. Returns how many were added.
 */
export async function seedDemoEvents(events: EventRepository, now: Date): Promise<number> {
  let added = 0;
  for (const { inDays, rupees, capacity, seatsLeft, ...details } of DEMO_EVENTS) {
    const startsAt = new Date(now.getTime() + inDays * DAY);
    startsAt.setUTCHours(EVENING_UTC.hours, EVENING_UTC.minutes, 0, 0);
    try {
      const event = await events.create({
        ...details,
        startsAt,
        priceInPaise: rupees * 100,
        totalCapacity: capacity,
      });
      if (seatsLeft !== undefined) {
        await events.withLockedEvent(event.id, (locked) =>
          locked.update({ seatsAvailable: seatsLeft }),
        );
      }
      added += 1;
    } catch (error) {
      if (!(error instanceof EventCodeTakenError)) throw error;
    }
  }
  return added;
}
