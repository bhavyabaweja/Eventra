import jwt from 'jsonwebtoken';
import type { Clock } from '../../shared/clock.js';
import type { TokenIssuer } from './token-issuer.js';
import type { Role } from './user.js';

/** How long an access token stays valid. */
export const TOKEN_LIFETIME_SECONDS = 3600;

/** HS256 needs a secret at least as long as its 256-bit output. */
export const MIN_SECRET_LENGTH = 32;

/** Refuses a weak secret. The message deliberately omits it, so it cannot end up in logs. */
export function assertStrongSecret(secret: string): void {
  if (secret.length < MIN_SECRET_LENGTH) {
    throw new Error(`The JWT secret must be at least ${MIN_SECRET_LENGTH} characters long`);
  }
}

export interface JwtTokenIssuerOptions {
  secret: string;
  clock: Clock;
}

/** Issues HS256-signed JWTs with the claims sub, role, iat and exp (1 hour). */
export class JwtTokenIssuer implements TokenIssuer {
  constructor(private readonly options: JwtTokenIssuerOptions) {
    assertStrongSecret(options.secret);
  }

  issue(subject: { id: string; role: Role }): string {
    const issuedAt = Math.floor(this.options.clock.now().getTime() / 1000);

    return jwt.sign(
      {
        sub: subject.id,
        role: subject.role,
        iat: issuedAt,
        exp: issuedAt + TOKEN_LIFETIME_SECONDS,
      },
      this.options.secret,
      { algorithm: 'HS256' },
    );
  }
}
