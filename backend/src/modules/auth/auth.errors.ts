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
