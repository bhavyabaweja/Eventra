import { config as loadEnv } from 'dotenv';
import { resolve } from 'node:path';
import { defineConfig, env } from 'prisma/config';

// The single .env lives at the repository root (docker-compose reads it too).
// dotenv never overrides variables that are already set, so a caller (such as the
// test setup) can point Prisma at a different database via DATABASE_URL.
loadEnv({ path: resolve(import.meta.dirname, '../.env'), quiet: true });

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: env('DATABASE_URL') },
});
