import type { Clock } from '../../shared/clock.js';
import type { TokenIssuer } from './token-issuer.js';
import type { Role } from './user.js';

/** How long an access token stays valid. */
export const TOKEN_LIFETIME_SECONDS = 3600;

/** HS256 needs a secret at least as long as its 256-bit output. */
export const MIN_SECRET_LENGTH = 32;

export interface JwtTokenIssuerOptions {
  secret: string;
  clock: Clock;
}

/** Issues HS256-signed JWTs with the claims sub, role, iat and exp (1 hour). */
export class JwtTokenIssuer implements TokenIssuer {
  constructor(private readonly options: JwtTokenIssuerOptions) {}

  issue(_subject: { id: string; role: Role }): string {
    throw new Error('not implemented');
  }
}
