import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { BcryptPasswordHasher } from '../../src/modules/auth/bcrypt-password-hasher.js';
import { PrismaUserRepository } from '../../src/modules/auth/prisma-user.repository.js';
import { seedAdmin } from '../../src/modules/auth/seed-admin.js';
import { createPrismaClient } from '../../src/shared/database.js';
import { userData } from '../support/factories.js';
import { getTestDatabaseUrl, resetDatabase } from '../support/test-database.js';

const database = createPrismaClient(getTestDatabaseUrl());
const passwordHasher = new BcryptPasswordHasher(4);
const dependencies = { users: new PrismaUserRepository(database), passwordHasher };
const admin = { name: 'Admin', email: 'Admin@Example.com ', password: 'Admin-Password-1' };

beforeEach(() => resetDatabase(database));
afterAll(() => database.$disconnect());

describe('seedAdmin', () => {
  it('creates an admin with a hashed password and a normalised email', async () => {
    expect(await seedAdmin(dependencies, admin)).toBe('created');

    const stored = await database.user.findUniqueOrThrow({
      where: { email: 'admin@example.com' },
    });
    expect(stored.role).toBe('ADMIN');
    expect(await passwordHasher.verify(admin.password, stored.passwordHash)).toBe(true);
  });

  it('can be run again without changing the existing admin', async () => {
    await seedAdmin(dependencies, admin);
    const before = await database.user.findMany();

    const result = await seedAdmin(dependencies, { ...admin, password: 'Different-Password-2' });

    expect(result).toBe('already-exists');
    expect(await database.user.findMany()).toEqual(before);
  });

  it('refuses to promote an existing regular user who registered that email', async () => {
    await database.user.create({ data: userData({ email: 'admin@example.com' }) });

    await expect(seedAdmin(dependencies, admin)).rejects.toThrow(/regular user/);

    expect((await database.user.findFirstOrThrow()).role).toBe('USER');
  });

  it.each([
    ['a weak password', { password: 'change-me'.slice(0, 7) }],
    ['a bad email', { email: 'not-an-email' }],
    ['a missing name', { name: undefined }],
  ])('rejects %s without creating anyone', async (_label, change) => {
    await expect(seedAdmin(dependencies, { ...admin, ...change })).rejects.toThrow(
      /Request validation failed/,
    );
    expect(await database.user.count()).toBe(0);
  });
});
