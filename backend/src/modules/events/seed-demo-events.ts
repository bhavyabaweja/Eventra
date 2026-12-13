import type { EventRepository } from './event.repository.js';

export function seedDemoEvents(_events: EventRepository, _now: Date): Promise<number> {
  return Promise.reject(new Error('not implemented'));
}
