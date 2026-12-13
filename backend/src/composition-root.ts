import type { AppDependencies } from './app.js';
import { AuthService } from './modules/auth/auth.service.js';
import { BcryptPasswordHasher } from './modules/auth/bcrypt-password-hasher.js';
import { JwtTokenIssuer } from './modules/auth/jwt-token-issuer.js';
import { JwtTokenVerifier } from './modules/auth/jwt-token-verifier.js';
import { PrismaUserRepository } from './modules/auth/prisma-user.repository.js';
import { BookingService } from './modules/bookings/booking.service.js';
import { PrismaBookingRepository } from './modules/bookings/prisma-booking.repository.js';
import { EventService } from './modules/events/event.service.js';
import { PrismaEventRepository } from './modules/events/prisma-event.repository.js';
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
  const clock = config.clock ?? systemClock;
  const jwt = { secret: config.jwtSecret, clock };

  return {
    authService: new AuthService({
      users: new PrismaUserRepository(database),
      passwordHasher: new BcryptPasswordHasher(config.bcryptCost),
      tokenIssuer: new JwtTokenIssuer(jwt),
    }),
    tokenVerifier: new JwtTokenVerifier(jwt),
    eventService: new EventService({ events: new PrismaEventRepository(database), clock }),
    bookingService: new BookingService({ bookings: new PrismaBookingRepository(database), clock }),
  };
}
