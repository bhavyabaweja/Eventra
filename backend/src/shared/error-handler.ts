import type { ErrorRequestHandler, Response } from 'express';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
  type ValidationDetail,
} from './errors.js';

function sendError(
  res: Response,
  status: number,
  code: string,
  message: string,
  details?: ValidationDetail[],
): void {
  res.status(status).json({ error: { code, message, ...(details && { details }) } });
}

/** Client errors raised by Express itself, such as body-parser rejecting malformed JSON. */
function asClientHttpError(error: unknown): { status: number; type?: unknown } | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const { status, type } = error as { status?: unknown; type?: unknown };
  return typeof status === 'number' && status >= 400 && status < 500 ? { status, type } : undefined;
}

/**
 * The single place where errors become HTTP responses, always as
 * { error: { code, message, details? } }. Unexpected errors return a generic 500 and
 * only their name is logged, because messages from the database layer can contain row data.
 */
export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  if (error instanceof ValidationError) {
    sendError(res, 400, 'VALIDATION_ERROR', error.message, error.details);
    return;
  }
  if (error instanceof UnauthorizedError) {
    sendError(res, 401, error.code, error.message);
    return;
  }
  if (error instanceof ForbiddenError) {
    sendError(res, 403, error.code, error.message);
    return;
  }
  if (error instanceof NotFoundError) {
    sendError(res, 404, error.code, error.message);
    return;
  }
  if (error instanceof ConflictError) {
    sendError(res, 409, error.code, error.message);
    return;
  }

  const clientError = asClientHttpError(error);
  if (clientError) {
    const isMalformedJson = clientError.type === 'entity.parse.failed';
    sendError(
      res,
      clientError.status,
      isMalformedJson ? 'INVALID_JSON' : 'BAD_REQUEST',
      isMalformedJson ? 'Request body is not valid JSON' : 'The request could not be processed',
    );
    return;
  }

  console.error('Unhandled error:', error instanceof Error ? error.name : typeof error);
  sendError(res, 500, 'INTERNAL_ERROR', 'Something went wrong');
};
