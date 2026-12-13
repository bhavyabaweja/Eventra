import { UnauthorizedError } from '../../shared/errors.js';

/**
 * Login failed. Deliberately identical for "no such account" and "wrong password", so the API
 * never reveals which emails are registered.
 */
export class InvalidCredentialsError extends UnauthorizedError {
  constructor() {
    super('INVALID_CREDENTIALS', 'Invalid email or password');
    this.name = 'InvalidCredentialsError';
  }
}

/** The request carries no usable credentials: no Authorization header, or not a Bearer one. */
export class AuthenticationRequiredError extends UnauthorizedError {
  constructor() {
    super('AUTHENTICATION_REQUIRED', 'Authentication required');
    this.name = 'AuthenticationRequiredError';
  }
}

/**
 * The access token is not acceptable: malformed, wrongly signed, tampered with, or missing a
 * required claim. One error for all of these, so a caller learns nothing about why it failed.
 */
export class InvalidAccessTokenError extends UnauthorizedError {
  constructor() {
    super('INVALID_TOKEN', 'Invalid access token');
    this.name = 'InvalidAccessTokenError';
  }
}

/** The access token is genuine but its lifetime is over, so the client should log in again. */
export class AccessTokenExpiredError extends UnauthorizedError {
  constructor() {
    super('TOKEN_EXPIRED', 'Access token has expired');
    this.name = 'AccessTokenExpiredError';
  }
}
