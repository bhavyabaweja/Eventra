import { describe, expect, it } from 'vitest';
import { InvalidCredentialsError } from './auth.errors.js';
import { AuthService } from './auth.service.js';
import type { PasswordHasher } from './password-hasher.js';
import type { TokenIssuer } from './token-issuer.js';
import type { Role, UserRecord } from './user.js';
import {
  EmailAlreadyRegisteredError,
  type NewUser,
  type UserRepository,
} from './user.repository.js';

const input = { name: 'Alice Example', email: 'alice@example.com', password: 'Correct-Horse-9' };
const FAKE_HASH = 'fake-hash-value';
const FAKE_TOKEN = 'fake.jwt.token';

const storedUser: UserRecord = {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Alice Example',
  email: 'alice@example.com',
  passwordHash: 'stored-hash-of-the-correct-password',
  role: 'USER',
  createdAt: new Date('2030-01-01T00:00:00.000Z'),
};

interface SetupOptions {
  hashFails?: boolean;
  emailTaken?: boolean;
  /** The account that already exists, if any. */
  existingUser?: UserRecord;
}

/** In-memory fakes that record how the service used them. */
function setup(options: SetupOptions = {}) {
  const createdUsers: NewUser[] = [];
  const hashedPasswords: string[] = [];
  const verifications: { password: string; hash: string | null }[] = [];
  const issuedFor: { id: string; role: Role }[] = [];

  const passwordHasher: PasswordHasher = {
    hash: (plainTextPassword) => {
      hashedPasswords.push(plainTextPassword);
      return options.hashFails
        ? Promise.reject(new Error('hashing failed'))
        : Promise.resolve(FAKE_HASH);
    },
    // Behaves like a real hasher: only the right password against the right hash matches
    verify: (password, hash) => {
      verifications.push({ password, hash });
      return Promise.resolve(
        hash !== null && hash === storedUser.passwordHash && password === input.password,
      );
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
    findByEmail: (email) =>
      Promise.resolve(options.existingUser?.email === email ? options.existingUser : null),
  };

  const tokenIssuer: TokenIssuer = {
    issue: (subject) => {
      issuedFor.push(subject);
      return FAKE_TOKEN;
    },
  };

  return {
    service: new AuthService({ users, passwordHasher, tokenIssuer }),
    createdUsers,
    hashedPasswords,
    verifications,
    issuedFor,
  };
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

/** The error a promise rejects with, typed for the assertions that follow. */
async function rejectionOf(promise: Promise<unknown>): Promise<InvalidCredentialsError> {
  try {
    await promise;
  } catch (error) {
    return error as InvalidCredentialsError;
  }
  throw new Error('expected the promise to reject');
}

describe('AuthService.login', () => {
  const credentials = { email: 'alice@example.com', password: 'Correct-Horse-9' };

  describe('with correct credentials', () => {
    it('returns the issued token together with the public user, without the hash', async () => {
      const { service } = setup({ existingUser: storedUser });

      const result = await service.login(credentials);

      expect(result).toEqual({
        token: FAKE_TOKEN,
        user: {
          id: storedUser.id,
          name: storedUser.name,
          email: storedUser.email,
          role: 'USER',
          createdAt: storedUser.createdAt,
        },
      });
      expect(JSON.stringify(result)).not.toContain(storedUser.passwordHash);
    });

    it('verifies the password against the stored hash', async () => {
      const { service, verifications } = setup({ existingUser: storedUser });

      await service.login(credentials);

      expect(verifications).toEqual([
        { password: credentials.password, hash: storedUser.passwordHash },
      ]);
    });

    it('issues the token for the stored id and role, so an admin gets an ADMIN token', async () => {
      const admin = { ...storedUser, role: 'ADMIN' } as const;
      const { service, issuedFor } = setup({ existingUser: admin });

      const result = await service.login(credentials);

      expect(issuedFor).toEqual([{ id: admin.id, role: 'ADMIN' }]);
      expect(result.user.role).toBe('ADMIN');
    });
  });

  describe('with incorrect credentials', () => {
    it('rejects a wrong password with InvalidCredentialsError and issues no token', async () => {
      const { service, issuedFor } = setup({ existingUser: storedUser });

      await expect(
        service.login({ ...credentials, password: 'Wrong-Password-1' }),
      ).rejects.toBeInstanceOf(InvalidCredentialsError);
      expect(issuedFor).toEqual([]);
    });

    it('rejects an unknown email with InvalidCredentialsError and issues no token', async () => {
      const { service, issuedFor } = setup();

      await expect(service.login(credentials)).rejects.toBeInstanceOf(InvalidCredentialsError);
      expect(issuedFor).toEqual([]);
    });

    it('still checks a password for an unknown email, so timing does not reveal the account', async () => {
      const { service, verifications } = setup();

      await expect(service.login(credentials)).rejects.toBeInstanceOf(InvalidCredentialsError);

      expect(verifications).toEqual([{ password: credentials.password, hash: null }]);
    });

    it('fails with the very same error for a wrong password and an unknown email', async () => {
      const wrongPassword = await rejectionOf(
        setup({ existingUser: storedUser }).service.login({
          ...credentials,
          password: 'Wrong-Password-1',
        }),
      );
      const unknownEmail = await rejectionOf(setup().service.login(credentials));

      expect(wrongPassword).toBeInstanceOf(InvalidCredentialsError);
      expect(unknownEmail).toBeInstanceOf(InvalidCredentialsError);
      expect(wrongPassword.code).toBe(unknownEmail.code);
      expect(wrongPassword.message).toBe(unknownEmail.message);
    });
  });
});
