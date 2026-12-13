import './load-env.js';
import { createApp } from './app.js';
import { buildAppDependencies } from './composition-root.js';
import { loadConfig } from './config.js';
import { createPrismaClient } from './shared/database.js';

const config = loadConfig(process.env);
const database = createPrismaClient(config.databaseUrl);
// Fail now, not on the first request, if the database cannot be reached
await database.$queryRaw`SELECT 1`;

const server = createApp(buildAppDependencies(database, config)).listen(config.port, (error) => {
  if (error) {
    throw error;
  }
  console.log(`Eventra API listening on port ${config.port}`);
});

/** Finishes requests in flight, then releases the database connections. */
function shutDown(): void {
  server.close(() => void database.$disconnect());
}
process.once('SIGINT', shutDown);
process.once('SIGTERM', shutDown);
