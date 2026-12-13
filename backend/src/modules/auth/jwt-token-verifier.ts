import jwt from 'jsonwebtoken';
import { z } from 'zod';
import type { Clock } from '../../shared/clock.js';
import { AccessTokenExpiredError, InvalidAccessTokenError } from './auth.errors.js';
import { assertStrongSecret } from './jwt-token-issuer.js';
import type { AuthenticatedUser, TokenVerifier } from './token-verifier.js';

/** The claims a token must carry. `exp` is required so that no token is valid for ever. */
const claimsSchema = z.object({
  sub: z.string().min(1),
  role: z.enum(['USER', 'ADMIN']),
  exp: z.number(),
});

export interface JwtTokenVerifierOptions {
  secret: string;
  clock: Clock;
}

/** Verifies the HS256 JWTs created by JwtTokenIssuer. */
export class JwtTokenVerifier implements TokenVerifier {
  constructor(private readonly options: JwtTokenVerifierOptions) {
    assertStrongSecret(options.secret);
  }

  verify(token: string): AuthenticatedUser {
    const claims = claimsSchema.safeParse(this.decode(token));
    if (!claims.success) {
      throw new InvalidAccessTokenError();
    }
    return { userId: claims.data.sub, role: claims.data.role };
  }

  /** Checks the signature first and then the time claims, so a forgery never reads as expired. */
  private decode(token: string): unknown {
    try {
      return jwt.verify(token, this.options.secret, {
        // Pinned, so the token cannot choose how it is checked (including "none")
        algorithms: ['HS256'],
        clockTimestamp: Math.floor(this.options.clock.now().getTime() / 1000),
      });
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new AccessTokenExpiredError();
      }
      throw new InvalidAccessTokenError();
    }
  }
}
