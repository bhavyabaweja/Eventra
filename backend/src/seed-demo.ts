import './load-env.js';
import { loadConfig } from './config.js';
import { PrismaEventRepository } from './modules/events/prisma-event.repository.js';
import { seedDemoEvents } from './modules/events/seed-demo-events.js';
import { createPrismaClient } from './shared/database.js';

const database = createPrismaClient(loadConfig(process.env).databaseUrl);

try {
  const added = await seedDemoEvents(new PrismaEventRepository(database), new Date());
  console.log(`Added ${added} demo events`);
} finally {
  await database.$disconnect();
}
