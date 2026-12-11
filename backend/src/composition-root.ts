import type { AppDependencies } from './app.js';
import { AuthService } from './modules/auth/auth.service.js';
import { BcryptPasswordHasher } from './modules/auth/bcrypt-password-hasher.js';
import { PrismaUserRepository } from './modules/auth/prisma-user.repository.js';
import type { PrismaClient } from './shared/database.js';

export interface AppConfig {
  /** bcrypt work factor. Production uses a high value; tests use the minimum for speed. */
  bcryptCost: number;
}

/** The one place where concrete implementations are chosen and connected. */
export function buildAppDependencies(database: PrismaClient, config: AppConfig): AppDependencies {
  const users = new PrismaUserRepository(database);
  const passwordHasher = new BcryptPasswordHasher(config.bcryptCost);

  return { authService: new AuthService({ users, passwordHasher }) };
}
