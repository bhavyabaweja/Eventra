import type { Role } from './user.js';

/** Who an access token says the caller is. */
export interface AuthenticatedUser {
  userId: string;
  role: Role;
}

/** Checks an access token and tells us who it belongs to. */
export interface TokenVerifier {
  /**
   * @throws AccessTokenExpiredError if the token is genuine but past its expiry.
   * @throws InvalidAccessTokenError for anything else wrong with it.
   */
  verify(token: string): AuthenticatedUser;
}
