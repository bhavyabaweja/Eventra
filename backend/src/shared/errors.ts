/**
 * Typed errors that services throw. They carry no HTTP knowledge; the error-handling
 * middleware decides which status code each one becomes.
 */

export interface ValidationDetail {
  field: string;
  message: string;
}

/** The request data is malformed or breaks a validation rule. */
export class ValidationError extends Error {
  constructor(readonly details: ValidationDetail[]) {
    super('Request validation failed');
    this.name = 'ValidationError';
  }
}

/** The caller could not be authenticated, for example wrong credentials or an invalid token. */
export class UnauthorizedError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

/** The caller is authenticated but not allowed to do this, for example a non-admin. */
export class ForbiddenError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ForbiddenError';
  }
}

/** The thing the request is about does not exist. */
export class NotFoundError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'NotFoundError';
  }
}

/** The request conflicts with the current state of a resource, such as a duplicate. */
export class ConflictError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ConflictError';
  }
}
