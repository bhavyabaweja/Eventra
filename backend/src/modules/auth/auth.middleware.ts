import type { RequestHandler, Response } from 'express';
import type { AuthenticatedUser, TokenVerifier } from './token-verifier.js';
import type { Role } from './user.js';

/**
 * Requires a valid Bearer access token and records who the caller is for later handlers.
 * Fails closed: until it is implemented, every request is rejected.
 */
export function authenticate(_verifier: TokenVerifier): RequestHandler {
  return (_req, _res, next) => {
    next(new Error('not implemented'));
  };
}

/** Allows only callers whose role is one of the given roles. Must run after `authenticate`. */
export function requireRole(..._roles: Role[]): RequestHandler {
  return (_req, _res, next) => {
    next(new Error('not implemented'));
  };
}

/**
 * The caller recorded by `authenticate`, for use in route handlers.
 * @throws AuthenticationRequiredError if `authenticate` has not run, so a route that forgot it
 *   fails closed instead of treating the caller as someone.
 */
export function getAuthenticatedUser(_res: Response): AuthenticatedUser {
  throw new Error('not implemented');
}
