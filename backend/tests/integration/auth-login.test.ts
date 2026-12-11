import bcrypt from 'bcryptjs';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type { Clock } from '../../src/shared/clock.js';
import { createPrismaClient } from '../../src/shared/database.js';
import { userData } from '../support/factories.js';
import { createTestApp, TEST_JWT_SECRET } from '../support/test-app.js';
import { getTestDatabaseUrl, resetDatabase } from '../support/test-database.js';

const database = createPrismaClient(getTestDatabaseUrl());
const app = createTestApp(database);

beforeEach(() => resetDatabase(database));
afterAll(() => database.$disconnect());

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const JWT_SHAPE = /^[\w-]+\.[\w-]+\.[\w-]+$/;

const alice = { name: 'Alice Example', email: 'alice@example.com', password: 'Correct-Horse-9' };
const credentials = { email: alice.email, password: alice.password };

interface LoginBody {
  token: string;
  user: { id: string; name: string; email: string; role: string; createdAt: string };
}
interface ErrorBody {
  error: { code: string; message: string; details?: { field: string; message: string }[] };
}

const login = (body?: unknown) =>
  request(app)
    .post('/api/auth/login')
    .send(body as object);

/** Registers Alice through the real endpoint, failing clearly if that does not work. */
async function registerAlice(): Promise<string> {
  const response = await request(app).post('/api/auth/register').send(alice);
  expect(response.status, 'precondition: registration should succeed').toBe(201);
  return (response.body as { user: { id: string } }).user.id;
}

const verifyToken = (token: string, options: jwt.VerifyOptions = {}) =>
  jwt.verify(token, TEST_JWT_SECRET, { algorithms: ['HS256'], ...options }) as JwtPayload;

describe('POST /api/auth/login', () => {
  describe('with valid credentials', () => {
    it('responds 200 with a token and the public user details', async () => {
      const userId = await registerAlice();

      const response = await login(credentials);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        token: expect.stringMatching(JWT_SHAPE) as string,
        user: {
          id: userId,
          name: 'Alice Example',
          email: 'alice@example.com',
          role: 'USER',
          createdAt: expect.stringMatching(ISO_UTC) as string,
        },
      });
      expect((response.body as LoginBody).user.id).toMatch(UUID);
    });

    it('never returns the password or its hash', async () => {
      await registerAlice();

      const response = await login(credentials);

      expect(response.status).toBe(200);
      expect(response.text).not.toContain(alice.password);
      expect(response.text).not.toMatch(/passwordHash|password_hash|\$2[aby]\$/);
    });

    it('matches the email regardless of case and surrounding spaces', async () => {
      await registerAlice();

      const response = await login({ ...credentials, email: '  ALICE@Example.com ' });

      expect(response.status).toBe(200);
    });

    it('does not create, change or delete any user', async () => {
      await registerAlice();
      const before = await database.user.findMany();

      const response = await login(credentials);

      expect(response.status).toBe(200);
      expect(await database.user.findMany()).toEqual(before);
    });
  });

  describe('the access token', () => {
    it('is an HS256 JWT whose subject is the user id and whose role is USER', async () => {
      const userId = await registerAlice();

      const { token } = (await login(credentials)).body as LoginBody;

      expect(jwt.decode(token, { complete: true })?.header).toEqual({ alg: 'HS256', typ: 'JWT' });
      expect(verifyToken(token)).toMatchObject({ sub: userId, role: 'USER' });
    });

    it('carries exactly the claims sub, role, iat and exp', async () => {
      await registerAlice();

      const { token } = (await login(credentials)).body as LoginBody;

      expect(Object.keys(verifyToken(token)).sort()).toEqual(['exp', 'iat', 'role', 'sub']);
    });

    it('is issued now and expires exactly one hour later', async () => {
      await registerAlice();
      const before = Math.floor(Date.now() / 1000);

      const { token } = (await login(credentials)).body as LoginBody;

      const claims = verifyToken(token);
      expect(claims.iat).toBeGreaterThanOrEqual(before);
      expect(claims.iat).toBeLessThanOrEqual(before + 5);
      expect(claims.exp).toBe((claims.iat as number) + 3600);
    });

    it('uses the application clock for its timestamps and is valid for exactly one hour', async () => {
      const issuedAt = 1_893_456_000; // 2030-01-01T00:00:00Z
      const clock: Clock = { now: () => new Date(issuedAt * 1000) };
      const appWithFixedClock = createTestApp(database, { clock });
      await request(appWithFixedClock).post('/api/auth/register').send(alice);

      const response = await request(appWithFixedClock).post('/api/auth/login').send(credentials);

      const { token } = response.body as LoginBody;
      expect(verifyToken(token, { clockTimestamp: issuedAt })).toMatchObject({
        iat: issuedAt,
        exp: issuedAt + 3600,
      });
      expect(() => verifyToken(token, { clockTimestamp: issuedAt + 3599 })).not.toThrow();
      expect(() => verifyToken(token, { clockTimestamp: issuedAt + 3600 })).toThrow(
        jwt.TokenExpiredError,
      );
    });

    it('is signed with the configured secret and with no other', async () => {
      await registerAlice();

      const { token } = (await login(credentials)).body as LoginBody;

      expect(() => verifyToken(token)).not.toThrow();
      expect(() => jwt.verify(token, 'some-other-secret-that-is-long-enough-123')).toThrow(
        jwt.JsonWebTokenError,
      );
    });

    it('has role ADMIN for an administrator created outside public registration', async () => {
      const passwordHash = await bcrypt.hash('Admin-Password-1', 4);
      const admin = await database.user.create({
        data: userData({ email: 'admin@example.com', name: 'Admin', role: 'ADMIN', passwordHash }),
      });

      const response = await login({ email: 'admin@example.com', password: 'Admin-Password-1' });

      expect(response.status).toBe(200);
      const body = response.body as LoginBody;
      expect(body.user.role).toBe('ADMIN');
      expect(verifyToken(body.token)).toMatchObject({ sub: admin.id, role: 'ADMIN' });
    });
  });

  describe('with invalid credentials', () => {
    const genericFailure = {
      error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' },
    };

    it('rejects a wrong password with a generic 401 and no token', async () => {
      await registerAlice();

      const response = await login({ ...credentials, password: 'Wrong-Password-1' });

      expect(response.status).toBe(401);
      expect(response.body).toEqual(genericFailure);
      expect(response.text).not.toMatch(/token/i);
    });

    it('rejects an unknown email with the same generic 401', async () => {
      await registerAlice();

      const response = await login({ ...credentials, email: 'nobody@example.com' });

      expect(response.status).toBe(401);
      expect(response.body).toEqual(genericFailure);
    });

    it('answers a wrong password and an unknown email identically, so accounts cannot be probed', async () => {
      await registerAlice();

      const wrongPassword = await login({ ...credentials, password: 'Wrong-Password-1' });
      const unknownEmail = await login({
        email: 'nobody@example.com',
        password: 'Wrong-Password-1',
      });

      expect(wrongPassword.status).toBe(401);
      expect(unknownEmail.status).toBe(401);
      expect(wrongPassword.text).toBe(unknownEmail.text);
      expect(wrongPassword.headers['content-length']).toBe(unknownEmail.headers['content-length']);
    });

    it('does not accept the stored hash as a password', async () => {
      await registerAlice();
      const { passwordHash } = await database.user.findFirstOrThrow();

      const response = await login({ ...credentials, password: passwordHash });

      expect(response.status).toBe(401);
    });

    it('does not accept a different user’s correct password', async () => {
      await registerAlice();
      await request(app)
        .post('/api/auth/register')
        .send({ name: 'Bob Example', email: 'bob@example.com', password: 'Bobs-Password-77' });

      const response = await login({ email: alice.email, password: 'Bobs-Password-77' });

      expect(response.status).toBe(401);
    });
  });

  describe('invalid input', () => {
    it.each([
      ['an empty object', {}, 'email'],
      ['a missing password', { email: alice.email }, 'password'],
      ['an empty password', { ...credentials, password: '' }, 'password'],
      ['an invalid email', { ...credentials, email: 'not-an-email' }, 'email'],
      ['a non-string password', { ...credentials, password: 12345678 }, 'password'],
      ['a password over 72 bytes', { ...credentials, password: 'a'.repeat(73) }, 'password'],
    ])('rejects %s with 400 and field-level details', async (_description, body, field) => {
      await registerAlice();

      const response = await login(body);

      expect(response.status).toBe(400);
      const { error } = response.body as ErrorBody;
      expect(error.code).toBe('VALIDATION_ERROR');
      expect(error.details).toEqual(
        expect.arrayContaining([{ field, message: expect.any(String) as string }]),
      );
      expect(response.text).not.toMatch(/token/i);
    });

    it('rejects unknown fields such as role instead of ignoring them', async () => {
      await registerAlice();

      const response = await login({ ...credentials, role: 'ADMIN' });

      expect(response.status).toBe(400);
      const { error } = response.body as ErrorBody;
      expect(error.details?.map((detail) => detail.field)).toContain('role');
    });

    it('does not echo a rejected password back in the response', async () => {
      const response = await login({ email: 'not-an-email', password: 'sh0rt-secret!' });

      expect(response.status).toBe(400);
      expect(response.text).not.toContain('sh0rt-secret!');
    });

    it('rejects a request with no body', async () => {
      const response = await request(app).post('/api/auth/login');

      expect(response.status).toBe(400);
      expect((response.body as ErrorBody).error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects malformed JSON with 400', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .send('{"email": "alice@example.com", ');

      expect(response.status).toBe(400);
      expect((response.body as ErrorBody).error.code).toBe('INVALID_JSON');
    });
  });
});
