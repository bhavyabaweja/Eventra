import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { PrismaEventRepository } from '../../src/modules/events/prisma-event.repository.js';
import { seedDemoEvents } from '../../src/modules/events/seed-demo-events.js';
import { createPrismaClient } from '../../src/shared/database.js';
import { getTestDatabaseUrl, resetDatabase } from '../support/test-database.js';

const database = createPrismaClient(getTestDatabaseUrl());
const events = new PrismaEventRepository(database);
const now = new Date('2029-06-01T12:00:00.000Z');
const stored = () => database.event.findMany({ orderBy: { code: 'asc' } });

beforeEach(() => resetDatabase(database));
afterAll(() => database.$disconnect());

describe('seedDemoEvents', () => {
  it('adds upcoming events in every category, including a sold-out one', async () => {
    const added = await seedDemoEvents(events, now);

    const all = await stored();
    expect(added).toBe(all.length);
    expect(all.length).toBeGreaterThanOrEqual(8);
    expect(all.every((event) => event.startsAt > now)).toBe(true);
    expect(new Set(all.map((event) => event.category)).size).toBe(4);
    expect(all.some((event) => event.seatsAvailable === 0)).toBe(true);
  });

  it('keeps a deployed demo stocked for at least two months', async () => {
    await seedDemoEvents(events, now);

    const inTwoMonths = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
    expect((await stored()).every((event) => event.startsAt > inTwoMonths)).toBe(true);
  });

  it('can be run again without duplicating or changing anything', async () => {
    await seedDemoEvents(events, now);
    const before = await stored();

    expect(await seedDemoEvents(events, now)).toBe(0);

    expect(await stored()).toEqual(before);
  });
});
