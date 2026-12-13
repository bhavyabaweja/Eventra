import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createPrismaClient } from '../../src/shared/database.js';
import { createTestApp } from '../support/test-app.js';
import { getTestDatabaseUrl } from '../support/test-database.js';

const database = createPrismaClient(getTestDatabaseUrl());
const app = createTestApp(database);

afterAll(() => database.$disconnect());

describe('unknown routes', () => {
  it('answers in the same JSON error format as everything else', async () => {
    const response = await request(app).get('/api/nothing-here');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: { code: 'ROUTE_NOT_FOUND', message: 'No such endpoint' },
    });
  });
});
