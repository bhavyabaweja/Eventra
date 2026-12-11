import { Prisma } from '../../generated/prisma/client.js';
import type { PrismaClient } from '../../shared/database.js';
import type { UserRecord } from './user.js';
import {
  EmailAlreadyRegisteredError,
  type NewUser,
  type UserRepository,
} from './user.repository.js';

/** PostgreSQL unique-constraint violation, as reported by Prisma. */
const UNIQUE_CONSTRAINT_VIOLATION = 'P2002';

/** Stores users in PostgreSQL through Prisma. */
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly database: PrismaClient) {}

  /**
   * Inserts straight away and lets the unique index on email decide. A "check, then insert"
   * would let two simultaneous registrations both pass the check; the index cannot be raced.
   */
  async create(user: NewUser): Promise<UserRecord> {
    try {
      return await this.database.user.create({ data: user });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === UNIQUE_CONSTRAINT_VIOLATION
      ) {
        throw new EmailAlreadyRegisteredError();
      }
      throw error;
    }
  }

  findByEmail(email: string): Promise<UserRecord | null> {
    return this.database.user.findUnique({ where: { email } });
  }
}
