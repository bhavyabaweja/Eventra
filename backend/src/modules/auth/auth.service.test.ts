import { describe, expect, it } from 'vitest';
import { AuthService } from './auth.service.js';
import type { PasswordHasher } from './password-hasher.js';
import type { UserRecord } from './user.js';
import {
  EmailAlreadyRegisteredError,
  type NewUser,
  type UserRepository,
} from './user.repository.js';

const input = { name: 'Alice Example', email: 'alice@example.com', password: 'Correct-Horse-9' };
const FAKE_HASH = 'fake-hash-value';

/** In-memory fakes that record how the service used them. */
function setup(options: { hashFails?: boolean; emailTaken?: boolean } = {}) {
  const createdUsers: NewUser[] = [];
  const hashedPasswords: string[] = [];

  const passwordHasher: PasswordHasher = {
    hash: (plainTextPassword) => {
      hashedPasswords.push(plainTextPassword);
      return options.hashFails
        ? Promise.reject(new Error('hashing failed'))
        : Promise.resolve(FAKE_HASH);
    },
  };

  const users: UserRepository = {
    create: (user) => {
      if (options.emailTaken) return Promise.reject(new EmailAlreadyRegisteredError());
      createdUsers.push(user);
      const record: UserRecord = {
        ...user,
        id: '11111111-1111-4111-8111-111111111111',
        createdAt: new Date('2030-01-01T00:00:00.000Z'),
      };
      return Promise.resolve(record);
    },
  };

  return { service: new AuthService({ users, passwordHasher }), createdUsers, hashedPasswords };
}

describe('AuthService.register', () => {
  it('stores the hash produced by the password hasher, never the plaintext password', async () => {
    const { service, createdUsers, hashedPasswords } = setup();

    await service.register(input);

    expect(hashedPasswords).toEqual([input.password]);
    expect(createdUsers).toHaveLength(1);
    expect(createdUsers[0]?.passwordHash).toBe(FAKE_HASH);
    expect(JSON.stringify(createdUsers)).not.toContain(input.password);
  });

  it('creates the user with the given name and email', async () => {
    const { service, createdUsers } = setup();

    await service.register(input);

    expect(createdUsers[0]).toMatchObject({ name: input.name, email: input.email });
  });

  it('returns the new user without the password hash', async () => {
    const { service } = setup();

    const user = await service.register(input);

    expect(user).toEqual({
      id: '11111111-1111-4111-8111-111111111111',
      name: input.name,
      email: input.email,
      role: 'USER',
      createdAt: new Date('2030-01-01T00:00:00.000Z'),
    });
    expect(user).not.toHaveProperty('passwordHash');
  });

  it('always creates a regular USER, even if the input smuggles in an ADMIN role', async () => {
    const { service, createdUsers } = setup();
    const maliciousInput = { ...input, role: 'ADMIN', isAdmin: true } as typeof input;

    const user = await service.register(maliciousInput);

    expect(createdUsers[0]?.role).toBe('USER');
    expect(user.role).toBe('USER');
  });

  it('reports an already registered email as EmailAlreadyRegisteredError', async () => {
    const { service } = setup({ emailTaken: true });

    await expect(service.register(input)).rejects.toBeInstanceOf(EmailAlreadyRegisteredError);
  });

  it('does not create a user when hashing the password fails', async () => {
    const { service, createdUsers } = setup({ hashFails: true });

    await expect(service.register(input)).rejects.toThrow('hashing failed');
    expect(createdUsers).toEqual([]);
  });
});
