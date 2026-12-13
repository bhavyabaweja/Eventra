import type { Clock } from '../../shared/clock.js';
import type { AuthenticatedUser, TokenVerifier } from './token-verifier.js';

export interface JwtTokenVerifierOptions {
  secret: string;
  clock: Clock;
}

/** Verifies the HS256 JWTs created by JwtTokenIssuer. */
export class JwtTokenVerifier implements TokenVerifier {
  constructor(private readonly options: JwtTokenVerifierOptions) {}

  verify(_token: string): AuthenticatedUser {
    throw new Error('not implemented');
  }
}
