import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createPrismaClient } from '../../src/shared/database.js';
import { createTestApp } from '../support/test-app.js';
import { getTestDatabaseUrl, resetDatabase } from '../support/test-database.js';

const database = createPrismaClient(getTestDatabaseUrl());
const app = createTestApp(database);

beforeEach(() => resetDatabase(database));
afterAll(() => database.$disconnect());

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

const alice = { name: 'Alice Example', email: 'alice@example.com', password: 'Correct-Horse-9' };

interface ErrorBody {
  error: { code: string; message: string; details?: { field: string; message: string }[] };
}

const register = (body?: unknown) =>
  request(app)
    .post('/api/auth/register')
    .send(body as object);

/** Registers a user that a test needs as a precondition, failing clearly if that does not work. */
const registerOk = async (body: unknown) => {
  const response = await register(body);
  expect(response.status, 'precondition: registration should succeed').toBe(201);
  return response;
};

describe('POST /api/auth/register', () => {
  describe('successful registration', () => {
    it('responds 201 with the new user, and nothing else', async () => {
      const response = await register(alice);

      expect(response.status).toBe(201);
      expect(response.body).toEqual({
        user: {
          id: expect.stringMatching(UUID) as string,
          name: 'Alice Example',
          email: 'alice@example.com',
          role: 'USER',
          createdAt: expect.stringMatching(ISO_UTC) as string,
        },
      });
    });

    it('never returns the password or its hash', async () => {
      const response = await register(alice);

      expect(response.status).toBe(201);
      expect(response.text).not.toContain(alice.password);
      expect(response.text).not.toMatch(/passwordHash|password_hash|\$2[aby]\$/);
    });

    it('stores exactly one USER with the registered details', async () => {
      await registerOk(alice);

      const users = await database.user.findMany();
      expect(users).toHaveLength(1);
      expect(users[0]).toMatchObject({
        name: 'Alice Example',
        email: 'alice@example.com',
        role: 'USER',
      });
    });

    it('trims the name and normalises the email before storing', async () => {
      const response = await register({
        ...alice,
        name: '  Alice Example  ',
        email: '  Alice@Example.COM ',
      });

      expect(response.status).toBe(201);
      const stored = await database.user.findFirstOrThrow();
      expect(stored.name).toBe('Alice Example');
      expect(stored.email).toBe('alice@example.com');
    });
  });

  describe('password hashing', () => {
    it('stores a bcrypt hash of the password, not the password itself', async () => {
      await registerOk(alice);

      const { passwordHash } = await database.user.findFirstOrThrow();
      expect(passwordHash).not.toBe(alice.password);
      expect(passwordHash).not.toContain(alice.password);
      expect(passwordHash).toMatch(/^\$2[aby]\$04\$/); // cost 4 comes from the test configuration
      expect(await bcrypt.compare(alice.password, passwordHash)).toBe(true);
    });

    it('gives two users with the same password different hashes', async () => {
      await registerOk(alice);
      await registerOk({ ...alice, email: 'bob@example.com', name: 'Bob Example' });

      const hashes = (await database.user.findMany()).map((user) => user.passwordHash);
      expect(new Set(hashes).size).toBe(2);
    });
  });

  describe('duplicate emails', () => {
    it('rejects a second registration with 409 and a clear error', async () => {
      await registerOk(alice);

      const response = await register({ ...alice, name: 'Someone Else' });

      expect(response.status).toBe(409);
      const { error } = response.body as ErrorBody;
      expect(error.code).toBe('EMAIL_ALREADY_REGISTERED');
      expect(error.message).toEqual(expect.any(String));
      expect(await database.user.count()).toBe(1);
    });

    it('treats the email as case-insensitive and ignores surrounding spaces', async () => {
      await registerOk(alice);

      const response = await register({ ...alice, email: '  ALICE@Example.com ' });

      expect(response.status).toBe(409);
      expect(await database.user.count()).toBe(1);
    });

    it('does not change the existing user when a duplicate is rejected', async () => {
      await registerOk(alice);

      const duplicate = await register({
        ...alice,
        name: 'Impostor',
        password: 'Another-Password-1',
      });

      expect(duplicate.status).toBe(409);
      const stored = await database.user.findFirstOrThrow();
      expect(stored.name).toBe('Alice Example');
      expect(await bcrypt.compare(alice.password, stored.passwordHash)).toBe(true);
    });

    it('lets exactly one of several simultaneous registrations succeed', async () => {
      const responses = await Promise.all(
        ['alice@example.com', 'ALICE@example.com', ' alice@Example.com', 'Alice@EXAMPLE.COM'].map(
          (email) => register({ ...alice, email }),
        ),
      );

      const statuses = responses.map((response) => response.status).sort();
      expect(statuses).toEqual([201, 409, 409, 409]);
      expect(await database.user.count()).toBe(1);
    });
  });

  describe('invalid input', () => {
    it.each([
      ['an empty object', {}, 'name'],
      ['a missing email', { name: alice.name, password: alice.password }, 'email'],
      ['an invalid email', { ...alice, email: 'not-an-email' }, 'email'],
      ['an empty name', { ...alice, name: '' }, 'name'],
      ['a too-short password', { ...alice, password: 'sh0rt!' }, 'password'],
      ['a password over 72 bytes', { ...alice, password: 'a'.repeat(73) }, 'password'],
      ['a non-string name', { ...alice, name: 42 }, 'name'],
    ])('rejects %s with 400 and field-level details', async (_description, body, field) => {
      const response = await register(body);

      expect(response.status).toBe(400);
      const { error } = response.body as ErrorBody;
      expect(error.code).toBe('VALIDATION_ERROR');
      expect(error.details).toEqual(
        expect.arrayContaining([{ field, message: expect.any(String) as string }]),
      );
      expect(await database.user.count()).toBe(0);
    });

    it('does not echo a rejected password back in the response', async () => {
      const response = await register({ ...alice, password: 'sh0rt!' });

      expect(response.status).toBe(400);
      expect(response.text).not.toContain('sh0rt!');
    });

    it('rejects a request with no body', async () => {
      const response = await request(app).post('/api/auth/register');

      expect(response.status).toBe(400);
      expect((response.body as ErrorBody).error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects an oversized body with 413 before reading it all', async () => {
      const response = await register({ ...alice, name: 'n'.repeat(20_000) });

      expect(response.status).toBe(413);
      expect((response.body as ErrorBody).error.code).toBe('BAD_REQUEST');
      expect(await database.user.count()).toBe(0);
    });

    it('rejects malformed JSON with 400', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .set('Content-Type', 'application/json')
        .send('{"name": "Alice", ');

      expect(response.status).toBe(400);
      expect((response.body as ErrorBody).error.code).toBe('INVALID_JSON');
      expect(await database.user.count()).toBe(0);
    });
  });

  describe('admin self-registration', () => {
    it.each([
      ['role ADMIN', { role: 'ADMIN' }],
      ['role admin in lower case', { role: 'admin' }],
      ['role USER', { role: 'USER' }],
      ['isAdmin true', { isAdmin: true }],
    ])('rejects a request that includes %s and creates no user', async (_description, extra) => {
      const response = await register({ ...alice, ...extra });

      expect(response.status).toBe(400);
      const { error } = response.body as ErrorBody;
      expect(error.code).toBe('VALIDATION_ERROR');
      expect(error.details?.map((detail) => detail.field)).toContain(Object.keys(extra)[0]);
      expect(await database.user.count()).toBe(0);
    });

    it('never creates an ADMIN through public registration', async () => {
      await registerOk(alice);
      const attempt = await register({ ...alice, email: 'bob@example.com', role: 'ADMIN' });

      expect(attempt.status).toBe(400);
      expect(await database.user.count()).toBe(1);
      expect(await database.user.count({ where: { role: 'ADMIN' } })).toBe(0);
    });
  });
});
