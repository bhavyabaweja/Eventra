import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { PrismaUserRepository } from '../../src/modules/auth/prisma-user.repository.js';
import { createPrismaClient } from '../../src/shared/database.js';
import { userData } from '../support/factories.js';
import { getTestDatabaseUrl, resetDatabase } from '../support/test-database.js';

const database = createPrismaClient(getTestDatabaseUrl());
const repository = new PrismaUserRepository(database);

beforeEach(() => resetDatabase(database));
afterAll(() => database.$disconnect());

describe('PrismaUserRepository.findByEmail', () => {
  it('returns the stored user, including the password hash the service needs to verify', async () => {
    const created = await database.user.create({
      data: userData({ email: 'alice@example.com', passwordHash: 'a-stored-hash', role: 'ADMIN' }),
    });

    const found = await repository.findByEmail('alice@example.com');

    expect(found).toEqual({
      id: created.id,
      email: 'alice@example.com',
      name: created.name,
      passwordHash: 'a-stored-hash',
      role: 'ADMIN',
      createdAt: created.createdAt,
    });
  });

  it('returns null when no user has that email', async () => {
    await database.user.create({ data: userData({ email: 'alice@example.com' }) });

    expect(await repository.findByEmail('nobody@example.com')).toBeNull();
  });

  it('returns the right user when several exist', async () => {
    await database.user.create({ data: userData({ email: 'alice@example.com', name: 'Alice' }) });
    await database.user.create({ data: userData({ email: 'bob@example.com', name: 'Bob' }) });

    expect(await repository.findByEmail('bob@example.com')).toMatchObject({ name: 'Bob' });
  });
});
