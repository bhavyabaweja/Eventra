import type { RequestHandler, Response } from 'express';
import { ForbiddenError } from '../../shared/errors.js';
import { AuthenticationRequiredError } from './auth.errors.js';
import type { AuthenticatedUser, TokenVerifier } from './token-verifier.js';
import type { Role } from './user.js';

/** `Bearer <token>`: exactly one token after the scheme, whose name is case-insensitive. */
const BEARER_HEADER = /^Bearer (\S+)$/i;

interface AuthLocals {
  user?: AuthenticatedUser;
}

/** Requires a valid Bearer access token and records who the caller is for later handlers. */
export function authenticate(verifier: TokenVerifier): RequestHandler {
  return (req, res, next) => {
    const token = BEARER_HEADER.exec(req.headers.authorization ?? '')?.[1];
    if (!token) {
      throw new AuthenticationRequiredError();
    }
    (res.locals as AuthLocals).user = verifier.verify(token);
    next();
  };
}

/** Allows only callers whose role is one of the given roles. Must run after `authenticate`. */
export function requireRole(...roles: Role[]): RequestHandler {
  return (_req, res, next) => {
    if (!roles.includes(getAuthenticatedUser(res).role)) {
      throw new ForbiddenError('FORBIDDEN', 'You do not have permission to do this');
    }
    next();
  };
}

/**
 * The caller recorded by `authenticate`, for use in route handlers.
 * @throws AuthenticationRequiredError if `authenticate` has not run, so a route that forgot it
 *   fails closed instead of treating the caller as someone.
 */
export function getAuthenticatedUser(res: Response): AuthenticatedUser {
  const { user } = res.locals as AuthLocals;
  if (!user) {
    throw new AuthenticationRequiredError();
  }
  return user;
}
