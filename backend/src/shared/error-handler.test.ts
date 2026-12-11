import express from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { errorHandler } from './error-handler.js';
import { ConflictError, ValidationError } from './errors.js';

/** A minimal app whose only route throws whatever error it is given. */
function appThrowing(error: Error) {
  const app = express();
  app.get('/boom', () => {
    throw error;
  });
  app.use(errorHandler);
  return app;
}

afterEach(() => vi.restoreAllMocks());

describe('errorHandler', () => {
  it('maps a ValidationError to 400 with its field details', async () => {
    const details = [{ field: 'email', message: 'Invalid email' }];

    const response = await request(appThrowing(new ValidationError(details))).get('/boom');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: { code: 'VALIDATION_ERROR', message: 'Request validation failed', details },
    });
  });

  it('maps a ConflictError to 409 using its own code', async () => {
    const response = await request(
      appThrowing(new ConflictError('SOME_CONFLICT', 'Already there')),
    ).get('/boom');

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: { code: 'SOME_CONFLICT', message: 'Already there' } });
  });

  describe('unexpected errors', () => {
    it('responds with a generic 500 that reveals nothing about the failure', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const secretDetail = 'row data: password_hash=$2b$04$abcdefghijklmnopqrstuv';

      const response = await request(appThrowing(new Error(secretDetail))).get('/boom');

      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' },
      });
      expect(response.text).not.toContain('password_hash');
    });

    it('logs only the error type, never its message, which could contain row data', async () => {
      const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);

      await request(appThrowing(new TypeError('password_hash=$2b$04$secret'))).get('/boom');

      expect(log).toHaveBeenCalledTimes(1);
      expect(JSON.stringify(log.mock.calls)).toContain('TypeError');
      expect(JSON.stringify(log.mock.calls)).not.toContain('password_hash');
    });
  });
});
