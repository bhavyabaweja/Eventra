import express from 'express';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import {
  authenticate,
  getAuthenticatedUser,
  requireRole,
} from '../../src/modules/auth/auth.middleware.js';
import { JwtTokenIssuer } from '../../src/modules/auth/jwt-token-issuer.js';
import { JwtTokenVerifier } from '../../src/modules/auth/jwt-token-verifier.js';
import type { Clock } from '../../src/shared/clock.js';
import { createPrismaClient } from '../../src/shared/database.js';
import { errorHandler } from '../../src/shared/error-handler.js';
import { signClaims, tamperWithPayload, unsignedToken } from '../support/jwt-helpers.js';
import { createTestApp, TEST_JWT_SECRET } from '../support/test-app.js';
import { getTestDatabaseUrl, resetDatabase } from '../support/test-database.js';

const USER_ID = '33333333-3333-4333-8333-333333333333';
const ADMIN_ID = '44444444-4444-4444-8444-444444444444';

// 2030-01-01T00:00:00Z as seconds since the epoch
const NOW = 1_893_456_000;
let nowSeconds = NOW;
const clock: Clock = { now: () => new Date(nowSeconds * 1000) };

const issuer = new JwtTokenIssuer({ secret: TEST_JWT_SECRET, clock });
const verifier = new JwtTokenVerifier({ secret: TEST_JWT_SECRET, clock });

/**
 * A small app with one route per access rule, so the middleware is tested through real HTTP
 * and the real error handler, independent of any feature module.
 */
function buildApp() {
  const app = express();
  app.get('/open', (_req, res) => {
    res.json({ ok: true });
  });
  app.get('/me', authenticate(verifier), (_req, res) => {
    res.json(getAuthenticatedUser(res));
  });
  app.get('/admin-only', authenticate(verifier), requireRole('ADMIN'), (_req, res) => {
    res.json({ secret: 'admin data' });
  });
  app.get('/any-member', authenticate(verifier), requireRole('USER', 'ADMIN'), (_req, res) => {
    res.json({ ok: true });
  });
  // Mistakes a developer could make: they must fail closed rather than let anyone in
  app.get('/forgot-authenticate-for-role', requireRole('ADMIN'), (_req, res) => {
    res.json({ secret: 'admin data' });
  });
  app.get('/forgot-authenticate-for-user', (_req, res) => {
    res.json(getAuthenticatedUser(res));
  });
  app.use(errorHandler);
  return app;
}

const app = buildApp();
const userToken = () => issuer.issue({ id: USER_ID, role: 'USER' });
const adminToken = () => issuer.issue({ id: ADMIN_ID, role: 'ADMIN' });

interface ErrorBody {
  error: { code: string; message: string };
}

beforeEach(() => {
  nowSeconds = NOW;
});

describe('authenticate', () => {
  describe('with a valid token', () => {
    it('lets a USER through and exposes their id and role to the handler', async () => {
      const response = await request(app).get('/me').set('Authorization', `Bearer ${userToken()}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ userId: USER_ID, role: 'USER' });
    });

    it('lets an ADMIN through and exposes their id and role to the handler', async () => {
      const response = await request(app).get('/me').set('Authorization', `Bearer ${adminToken()}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ userId: ADMIN_ID, role: 'ADMIN' });
    });

    it('accepts the Bearer scheme in any letter case', async () => {
      const response = await request(app).get('/me').set('Authorization', `bearer ${userToken()}`);

      expect(response.status).toBe(200);
    });

    it('does not interfere with routes that do not use it', async () => {
      const response = await request(app).get('/open');

      expect(response.status).toBe(200);
    });
  });

  describe('without usable credentials', () => {
    it('rejects a request with no Authorization header', async () => {
      const response = await request(app).get('/me');

      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        error: { code: 'AUTHENTICATION_REQUIRED', message: 'Authentication required' },
      });
    });

    it.each([
      ['an empty header', ''],
      ['only the scheme', 'Bearer'],
      ['the scheme and a space but no token', 'Bearer '],
      ['a different scheme (Basic)', 'Basic dXNlcjpwYXNz'],
      ['a token without any scheme', 'abc.def.ghi'],
      ['a token with three parts after the scheme', 'Bearer abc def ghi'],
    ])('rejects %s with 401', async (_label, header) => {
      const response = await request(app).get('/me').set('Authorization', header);

      expect(response.status).toBe(401);
      expect((response.body as ErrorBody).error.code).toMatch(
        /^(AUTHENTICATION_REQUIRED|INVALID_TOKEN)$/,
      );
    });

    it('does not accept the token from a query string or a cookie', async () => {
      const queryString = await request(app).get(`/me?access_token=${userToken()}`);
      const cookie = await request(app).get('/me').set('Cookie', `token=${userToken()}`);

      expect(queryString.status).toBe(401);
      expect(cookie.status).toBe(401);
    });
  });

  describe('with an invalid token', () => {
    it('rejects a token that is not a JWT with 401 INVALID_TOKEN', async () => {
      const response = await request(app).get('/me').set('Authorization', 'Bearer not-a-jwt');

      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        error: { code: 'INVALID_TOKEN', message: 'Invalid access token' },
      });
    });

    it('rejects a token signed with another secret', async () => {
      const forged = signClaims('another-secret-that-is-also-long-enough-ok', {
        sub: ADMIN_ID,
        role: 'ADMIN',
        iat: NOW,
        exp: NOW + 3600,
      });

      const response = await request(app).get('/me').set('Authorization', `Bearer ${forged}`);

      expect(response.status).toBe(401);
      expect((response.body as ErrorBody).error.code).toBe('INVALID_TOKEN');
    });

    it('rejects a token whose payload was edited to become an admin', async () => {
      const tampered = tamperWithPayload(userToken(), { role: 'ADMIN' });

      const response = await request(app)
        .get('/admin-only')
        .set('Authorization', `Bearer ${tampered}`);

      expect(response.status).toBe(401);
      expect((response.body as ErrorBody).error.code).toBe('INVALID_TOKEN');
      expect(response.text).not.toContain('admin data');
    });

    it('rejects an unsigned token that claims alg "none"', async () => {
      const unsigned = unsignedToken({ sub: ADMIN_ID, role: 'ADMIN', iat: NOW, exp: NOW + 3600 });

      const response = await request(app)
        .get('/admin-only')
        .set('Authorization', `Bearer ${unsigned}`);

      expect(response.status).toBe(401);
      expect(response.text).not.toContain('admin data');
    });
  });

  describe('with an expired token', () => {
    it('rejects it with 401 TOKEN_EXPIRED once an hour has passed', async () => {
      const token = userToken();
      nowSeconds = NOW + 3600;

      const response = await request(app).get('/me').set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        error: { code: 'TOKEN_EXPIRED', message: 'Access token has expired' },
      });
    });

    it('still accepts it until the last second of its hour', async () => {
      const token = userToken();
      nowSeconds = NOW + 3599;

      const response = await request(app).get('/me').set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
    });
  });

  it('never reveals the token or the secret in a rejection', async () => {
    const forged = signClaims('another-secret-that-is-also-long-enough-ok', {
      sub: USER_ID,
      role: 'USER',
      exp: NOW + 3600,
    });

    const response = await request(app).get('/me').set('Authorization', `Bearer ${forged}`);

    expect(response.status).toBe(401);
    expect(response.text).not.toContain(forged);
    expect(response.text).not.toContain(TEST_JWT_SECRET);
  });
});

describe('requireRole', () => {
  it('lets an ADMIN into an admin-only route', async () => {
    const response = await request(app)
      .get('/admin-only')
      .set('Authorization', `Bearer ${adminToken()}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ secret: 'admin data' });
  });

  it('refuses a USER on an admin-only route with 403, not 401', async () => {
    const response = await request(app)
      .get('/admin-only')
      .set('Authorization', `Bearer ${userToken()}`);

    expect(response.status).toBe(403);
    expect(response.body).toEqual({
      error: { code: 'FORBIDDEN', message: 'You do not have permission to do this' },
    });
    expect(response.text).not.toContain('admin data');
  });

  it('asks for authentication, with 401, before it considers the role', async () => {
    const response = await request(app).get('/admin-only');

    expect(response.status).toBe(401);
    expect((response.body as ErrorBody).error.code).toBe('AUTHENTICATION_REQUIRED');
  });

  it('rejects an expired admin token with 401, not as a permitted admin', async () => {
    const token = adminToken();
    nowSeconds = NOW + 3600;

    const response = await request(app).get('/admin-only').set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.text).not.toContain('admin data');
  });

  it('accepts any of several allowed roles', async () => {
    const asUser = await request(app)
      .get('/any-member')
      .set('Authorization', `Bearer ${userToken()}`);
    const asAdmin = await request(app)
      .get('/any-member')
      .set('Authorization', `Bearer ${adminToken()}`);

    expect(asUser.status).toBe(200);
    expect(asAdmin.status).toBe(200);
  });

  it('judges the role inside the signed token, not anything else in the request', async () => {
    const response = await request(app)
      .get('/admin-only')
      .set('Authorization', `Bearer ${userToken()}`)
      .set('X-User-Role', 'ADMIN')
      .query({ role: 'ADMIN' });

    expect(response.status).toBe(403);
  });
});

describe('failing closed when a route is wired wrongly', () => {
  it('requireRole without authenticate in front of it denies everyone, even an admin', async () => {
    const response = await request(app)
      .get('/forgot-authenticate-for-role')
      .set('Authorization', `Bearer ${adminToken()}`);

    expect(response.status).toBe(401);
    expect(response.text).not.toContain('admin data');
  });

  it('getAuthenticatedUser without authenticate in front of it does not invent a user', async () => {
    const response = await request(app)
      .get('/forgot-authenticate-for-user')
      .set('Authorization', `Bearer ${userToken()}`);

    expect(response.status).toBe(401);
    expect((response.body as ErrorBody).error.code).toBe('AUTHENTICATION_REQUIRED');
  });
});

describe('with a token from the real login endpoint', () => {
  const database = createPrismaClient(getTestDatabaseUrl());
  // The real application issues the token; the test app above verifies it with the same secret
  const realApp = createTestApp(database, { clock });
  const alice = { name: 'Alice Example', email: 'alice@example.com', password: 'Correct-Horse-9' };

  beforeEach(() => resetDatabase(database));
  afterAll(() => database.$disconnect());

  it('is accepted by authenticate, and identifies the registered user', async () => {
    const registered = await request(realApp).post('/api/auth/register').send(alice);
    expect(registered.status, 'precondition: registration should succeed').toBe(201);
    const login = await request(realApp)
      .post('/api/auth/login')
      .send({ email: alice.email, password: alice.password });
    expect(login.status, 'precondition: login should succeed').toBe(200);
    const { token } = login.body as { token: string };

    const response = await request(app).get('/me').set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      userId: (registered.body as { user: { id: string } }).user.id,
      role: 'USER',
    });
  });

  it('is refused on an admin-only route, because registration never creates admins', async () => {
    await request(realApp).post('/api/auth/register').send(alice);
    const login = await request(realApp)
      .post('/api/auth/login')
      .send({ email: alice.email, password: alice.password });
    const { token } = login.body as { token: string };

    const response = await request(app).get('/admin-only').set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(403);
  });
});
