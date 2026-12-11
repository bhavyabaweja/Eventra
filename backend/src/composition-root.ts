import type { AppDependencies } from './app.js';
import { AuthService } from './modules/auth/auth.service.js';
import { BcryptPasswordHasher } from './modules/auth/bcrypt-password-hasher.js';
import { JwtTokenIssuer } from './modules/auth/jwt-token-issuer.js';
import { PrismaUserRepository } from './modules/auth/prisma-user.repository.js';
import { systemClock, type Clock } from './shared/clock.js';
import type { PrismaClient } from './shared/database.js';

export interface AppConfig {
  /** bcrypt work factor. Production uses a high value; tests use the minimum for speed. */
  bcryptCost: number;
  /** Secret used to sign access tokens (HS256). At least 32 characters; never hard-coded. */
  jwtSecret: string;
  /** Source of the current time. Defaults to the system clock. */
  clock?: Clock;
}

/** The one place where concrete implementations are chosen and connected. */
export function buildAppDependencies(database: PrismaClient, config: AppConfig): AppDependencies {
  const users = new PrismaUserRepository(database);
  const passwordHasher = new BcryptPasswordHasher(config.bcryptCost);
  const tokenIssuer = new JwtTokenIssuer({
    secret: config.jwtSecret,
    clock: config.clock ?? systemClock,
  });

  return { authService: new AuthService({ users, passwordHasher, tokenIssuer }) };
}
