/** The source of "now". Injected so time-dependent behaviour is testable without real waiting. */
export interface Clock {
  now(): Date;
}

export const systemClock: Clock = { now: () => new Date() };
