import { beforeEach, describe, expect, it } from 'vitest';
import type { Clock } from '../../shared/clock.js';
import {
  signClaims,
  tamperWithPayload,
  tamperWithSignature,
  unsignedToken,
} from '../../../tests/support/jwt-helpers.js';
import { AccessTokenExpiredError, InvalidAccessTokenError } from './auth.errors.js';
import { JwtTokenIssuer, MIN_SECRET_LENGTH, TOKEN_LIFETIME_SECONDS } from './jwt-token-issuer.js';
import { JwtTokenVerifier } from './jwt-token-verifier.js';

const SECRET = 'a-test-secret-that-is-comfortably-longer-than-32-characters';
const OTHER_SECRET = 'a-different-secret-of-sufficient-length-1';
const USER_ID = '33333333-3333-4333-8333-333333333333';

// 2030-01-01T00:00:00Z as seconds since the epoch
const ISSUED_AT = 1_893_456_000;
const EXPIRES_AT = ISSUED_AT + TOKEN_LIFETIME_SECONDS;

/** A clock the tests can move, so expiry needs no real waiting. */
function controllableClock(startSeconds: number): Clock & { setSeconds(seconds: number): void } {
  let seconds = startSeconds;
  return {
    now: () => new Date(seconds * 1000),
    setSeconds: (value) => {
      seconds = value;
    },
  };
}

const clock = controllableClock(ISSUED_AT);
const issuer = new JwtTokenIssuer({ secret: SECRET, clock });
const verifier = new JwtTokenVerifier({ secret: SECRET, clock });

const claims = (overrides: Record<string, unknown> = {}) => ({
  sub: USER_ID,
  role: 'USER',
  iat: ISSUED_AT,
  exp: EXPIRES_AT,
  ...overrides,
});

/** Runs `verify` and returns what it threw, failing the test if it did not throw. */
function failureOf(token: string): unknown {
  try {
    verifier.verify(token);
  } catch (error) {
    return error;
  }
  throw new Error('expected verify to throw, but it returned');
}

describe('JwtTokenVerifier', () => {
  describe('configuration', () => {
    it('rejects a secret shorter than 32 characters, like the issuer', () => {
      const tooShort = 'x'.repeat(MIN_SECRET_LENGTH - 1);

      expect(() => new JwtTokenVerifier({ secret: tooShort, clock })).toThrow(
        /at least 32 characters/,
      );
    });

    it('never puts the secret in an error message', () => {
      expect(() => new JwtTokenVerifier({ secret: 'short-secret', clock })).toThrow(
        expect.objectContaining({ message: expect.not.stringContaining('short-secret') as string }),
      );
    });
  });

  beforeEach(() => clock.setSeconds(ISSUED_AT));

  describe('a valid token', () => {
    it('returns the user id and role it was issued for', () => {
      const token = issuer.issue({ id: USER_ID, role: 'USER' });

      expect(verifier.verify(token)).toEqual({ userId: USER_ID, role: 'USER' });
    });

    it('returns the ADMIN role for an admin token', () => {
      const token = issuer.issue({ id: USER_ID, role: 'ADMIN' });

      expect(verifier.verify(token)).toEqual({ userId: USER_ID, role: 'ADMIN' });
    });

    it('returns only userId and role, nothing else from the token', () => {
      const token = signClaims(SECRET, claims({ role: 'ADMIN', isSuperUser: true }));

      expect(Object.keys(verifier.verify(token)).sort()).toEqual(['role', 'userId']);
    });

    it('is still accepted one second before it expires', () => {
      const token = issuer.issue({ id: USER_ID, role: 'USER' });
      clock.setSeconds(EXPIRES_AT - 1);

      expect(verifier.verify(token)).toEqual({ userId: USER_ID, role: 'USER' });
    });
  });

  describe('an expired token', () => {
    it('is rejected at the moment it expires', () => {
      const token = issuer.issue({ id: USER_ID, role: 'USER' });
      clock.setSeconds(EXPIRES_AT);

      expect(failureOf(token)).toBeInstanceOf(AccessTokenExpiredError);
    });

    it('is rejected long after it expired', () => {
      const token = issuer.issue({ id: USER_ID, role: 'ADMIN' });
      clock.setSeconds(EXPIRES_AT + 30 * 24 * 3600);

      expect(failureOf(token)).toBeInstanceOf(AccessTokenExpiredError);
    });

    it('is judged by the injected clock, not the real one', () => {
      // Issued and expired in 2030 by the fake clock, but the real time is still before that
      const token = issuer.issue({ id: USER_ID, role: 'USER' });
      clock.setSeconds(EXPIRES_AT + 1);

      expect(failureOf(token)).toBeInstanceOf(AccessTokenExpiredError);
    });

    it('is reported as invalid, not expired, when its signature is also wrong', () => {
      // Otherwise anyone could probe the expiry of a token they forged
      const forged = signClaims(OTHER_SECRET, claims());
      clock.setSeconds(EXPIRES_AT + 1);

      expect(failureOf(forged)).toBeInstanceOf(InvalidAccessTokenError);
    });
  });

  describe('a token that is not genuine', () => {
    const issueUserToken = () => issuer.issue({ id: USER_ID, role: 'USER' });

    it('is rejected when signed with a different secret', () => {
      expect(failureOf(signClaims(OTHER_SECRET, claims()))).toBeInstanceOf(InvalidAccessTokenError);
    });

    it('is rejected when the payload was changed to say ADMIN but the signature was kept', () => {
      const tampered = tamperWithPayload(issueUserToken(), { role: 'ADMIN' });

      expect(failureOf(tampered)).toBeInstanceOf(InvalidAccessTokenError);
    });

    it('is rejected when the payload was changed to another user id', () => {
      const tampered = tamperWithPayload(issueUserToken(), {
        sub: '44444444-4444-4444-8444-444444444444',
      });

      expect(failureOf(tampered)).toBeInstanceOf(InvalidAccessTokenError);
    });

    it('is rejected when the expiry was extended but the signature was kept', () => {
      const tampered = tamperWithPayload(issueUserToken(), { exp: EXPIRES_AT + 1_000_000 });
      clock.setSeconds(EXPIRES_AT + 10);

      expect(failureOf(tampered)).toBeInstanceOf(InvalidAccessTokenError);
    });

    it('is rejected when the signature was corrupted', () => {
      expect(failureOf(tamperWithSignature(issueUserToken()))).toBeInstanceOf(
        InvalidAccessTokenError,
      );
    });

    it('is rejected when the signature was removed', () => {
      const [header, payload] = issueUserToken().split('.');

      expect(failureOf(`${header}.${payload}.`)).toBeInstanceOf(InvalidAccessTokenError);
    });

    it('is rejected when it claims alg "none" and carries no signature', () => {
      expect(failureOf(unsignedToken(claims({ role: 'ADMIN' })))).toBeInstanceOf(
        InvalidAccessTokenError,
      );
    });

    it.each(['HS384', 'HS512'] as const)(
      'is rejected when signed with %s, even with the right secret: only HS256 is accepted',
      (algorithm) => {
        expect(failureOf(signClaims(SECRET, claims(), algorithm))).toBeInstanceOf(
          InvalidAccessTokenError,
        );
      },
    );

    it.each([
      ['an empty string', ''],
      ['a word', 'not-a-token'],
      ['two segments', 'aaa.bbb'],
      ['four segments', 'aaa.bbb.ccc.ddd'],
      ['three segments that are not base64 JSON', 'aaa.bbb.ccc'],
      ['whitespace', '   '],
    ])('is rejected when it is %s', (_label, token) => {
      expect(failureOf(token)).toBeInstanceOf(InvalidAccessTokenError);
    });

    it('is rejected when it is not valid yet (nbf in the future)', () => {
      const token = signClaims(SECRET, claims({ nbf: ISSUED_AT + 600 }));

      expect(failureOf(token)).toBeInstanceOf(InvalidAccessTokenError);
    });
  });

  describe('a correctly signed token with unusable claims', () => {
    it.each([
      ['no sub', { sub: undefined }],
      ['an empty sub', { sub: '' }],
      ['a numeric sub', { sub: 42 }],
      ['no role', { role: undefined }],
      ['an unknown role', { role: 'SUPERUSER' }],
      ['a lower-case role', { role: 'admin' }],
      ['a role that is not a string', { role: ['ADMIN'] }],
      ['no exp, so it would never expire', { exp: undefined }],
    ])('is rejected when it has %s', (_label, overrides) => {
      const token = signClaims(SECRET, claims(overrides));

      expect(failureOf(token)).toBeInstanceOf(InvalidAccessTokenError);
    });
  });

  describe('the errors it throws', () => {
    it('are UnauthorizedErrors with distinct, stable codes', () => {
      const expired = (() => {
        const token = issuer.issue({ id: USER_ID, role: 'USER' });
        clock.setSeconds(EXPIRES_AT);
        return failureOf(token);
      })();
      const invalid = failureOf('not-a-token');

      expect(expired).toMatchObject({ code: 'TOKEN_EXPIRED', message: 'Access token has expired' });
      expect(invalid).toMatchObject({ code: 'INVALID_TOKEN', message: 'Invalid access token' });
    });

    it('give the same message whatever was wrong with the token', () => {
      const reasons = [
        failureOf('not-a-token'),
        failureOf(signClaims(OTHER_SECRET, claims())),
        failureOf(tamperWithSignature(issuer.issue({ id: USER_ID, role: 'USER' }))),
        failureOf(unsignedToken(claims())),
        failureOf(signClaims(SECRET, claims({ role: 'SUPERUSER' }))),
      ].map((error) => (error as Error).message);

      expect(new Set(reasons)).toEqual(new Set(['Invalid access token']));
    });

    it('never contain the token or the secret', () => {
      const token = signClaims(OTHER_SECRET, claims());

      const error = failureOf(token) as Error;

      expect(error, 'precondition: a forged token is rejected as invalid').toBeInstanceOf(
        InvalidAccessTokenError,
      );
      expect(JSON.stringify({ message: error.message, name: error.name })).not.toContain(token);
      expect(error.message).not.toContain(SECRET);
    });
  });
});
