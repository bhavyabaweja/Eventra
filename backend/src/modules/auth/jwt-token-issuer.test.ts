import jwt, { type JwtPayload } from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import type { Clock } from '../../shared/clock.js';
import { JwtTokenIssuer, MIN_SECRET_LENGTH, TOKEN_LIFETIME_SECONDS } from './jwt-token-issuer.js';

const SECRET = 'a-test-secret-that-is-comfortably-longer-than-32-characters';
const subject = { id: '33333333-3333-4333-8333-333333333333', role: 'ADMIN' } as const;

// 2030-01-01T00:00:00Z as seconds since the epoch
const ISSUED_AT = 1_893_456_000;
const fixedClock: Clock = { now: () => new Date(ISSUED_AT * 1000) };

const issuer = new JwtTokenIssuer({ secret: SECRET, clock: fixedClock });
const verifyAt = (token: string, atSeconds: number, secret = SECRET) =>
  jwt.verify(token, secret, { algorithms: ['HS256'], clockTimestamp: atSeconds }) as JwtPayload;

describe('JwtTokenIssuer', () => {
  describe('configuration', () => {
    it('lives for exactly one hour', () => {
      expect(TOKEN_LIFETIME_SECONDS).toBe(3600);
    });

    it('rejects a secret shorter than 32 characters', () => {
      const tooShort = 'x'.repeat(MIN_SECRET_LENGTH - 1);

      expect(() => new JwtTokenIssuer({ secret: tooShort, clock: fixedClock })).toThrow(
        /at least 32 characters/,
      );
    });

    it('accepts a secret of exactly 32 characters', () => {
      const minimal = 'x'.repeat(MIN_SECRET_LENGTH);

      expect(() => new JwtTokenIssuer({ secret: minimal, clock: fixedClock })).not.toThrow();
    });

    it('never puts the secret in an error message', () => {
      const tooShort = 'short-secret';

      expect(() => new JwtTokenIssuer({ secret: tooShort, clock: fixedClock })).toThrow(
        expect.objectContaining({ message: expect.not.stringContaining(tooShort) as string }),
      );
    });
  });

  describe('the issued token', () => {
    it('is a JWT signed with HS256', () => {
      const decoded = jwt.decode(issuer.issue(subject), { complete: true });

      expect(decoded?.header).toEqual({ alg: 'HS256', typ: 'JWT' });
    });

    it('verifies with the secret, and only with the secret', () => {
      const token = issuer.issue(subject);

      expect(() => verifyAt(token, ISSUED_AT)).not.toThrow();
      expect(() => verifyAt(token, ISSUED_AT, 'a-different-secret-of-sufficient-length-1')).toThrow(
        jwt.JsonWebTokenError,
      );
    });

    it('carries exactly the claims sub, role, iat and exp, and nothing personal', () => {
      const claims = verifyAt(issuer.issue(subject), ISSUED_AT);

      expect(claims).toEqual({
        sub: subject.id,
        role: 'ADMIN',
        iat: ISSUED_AT,
        exp: ISSUED_AT + 3600,
      });
    });

    it('records the role it was issued for', () => {
      const claims = verifyAt(issuer.issue({ ...subject, role: 'USER' }), ISSUED_AT);

      expect(claims.role).toBe('USER');
    });

    it('takes its issued-at time from the injected clock, in whole seconds', () => {
      const laterClock: Clock = { now: () => new Date((ISSUED_AT + 500) * 1000 + 999) };
      const later = new JwtTokenIssuer({ secret: SECRET, clock: laterClock });

      const claims = jwt.decode(later.issue(subject)) as JwtPayload;

      expect(claims.iat).toBe(ISSUED_AT + 500);
      expect(claims.exp).toBe(ISSUED_AT + 500 + 3600);
    });
  });

  describe('expiry', () => {
    it('is still valid one second before the hour is up', () => {
      const token = issuer.issue(subject);

      expect(() => verifyAt(token, ISSUED_AT + 3599)).not.toThrow();
    });

    it('is expired once the hour is up', () => {
      const token = issuer.issue(subject);

      expect(() => verifyAt(token, ISSUED_AT + 3600)).toThrow(jwt.TokenExpiredError);
    });

    it('is expired long after it was issued', () => {
      const token = issuer.issue(subject);

      expect(() => verifyAt(token, ISSUED_AT + 86_400)).toThrow(jwt.TokenExpiredError);
    });
  });
});
