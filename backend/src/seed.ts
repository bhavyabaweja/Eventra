import './load-env.js';
import { loadConfig } from './config.js';
import { BcryptPasswordHasher } from './modules/auth/bcrypt-password-hasher.js';
import { PrismaUserRepository } from './modules/auth/prisma-user.repository.js';
import { seedAdmin } from './modules/auth/seed-admin.js';
import { createPrismaClient } from './shared/database.js';

const config = loadConfig(process.env);
const database = createPrismaClient(config.databaseUrl);

try {
  const result = await seedAdmin(
    {
      users: new PrismaUserRepository(database),
      passwordHasher: new BcryptPasswordHasher(config.bcryptCost),
    },
    {
      name: process.env['ADMIN_NAME'],
      email: process.env['ADMIN_EMAIL'],
      password: process.env['ADMIN_PASSWORD'],
    },
  );
  console.log(result === 'created' ? 'Admin account created' : 'Admin account already exists');
} finally {
  await database.$disconnect();
}
