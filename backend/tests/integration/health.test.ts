import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createPrismaClient } from '../../src/shared/database.js';
import { createTestApp } from '../support/test-app.js';
import { getTestDatabaseUrl } from '../support/test-database.js';

const database = createPrismaClient(getTestDatabaseUrl());

afterAll(() => database.$disconnect());

describe('GET /api/health', () => {
  it('responds with 200 and a JSON body reporting status "ok"', async () => {
    const response = await request(createTestApp(database)).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.body).toEqual({ status: 'ok' });
  });
});
