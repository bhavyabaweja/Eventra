import type { PrismaClient } from '../../shared/database.js';
import type { UserRecord } from './user.js';
import type { NewUser, UserRepository } from './user.repository.js';

/** Stores users in PostgreSQL through Prisma. */
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly database: PrismaClient) {}

  create(_user: NewUser): Promise<UserRecord> {
    return Promise.reject(new Error('not implemented'));
  }
}
