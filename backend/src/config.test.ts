import { describe, expect, it } from 'vitest';
import { loadConfig } from './config.js';

const valid = {
  DATABASE_URL: 'postgresql://app:pw@localhost:5432/eventra_dev',
  JWT_SECRET: 'x'.repeat(32),
};

describe('loadConfig', () => {
  it('reads the required values and applies safe defaults', () => {
    expect(loadConfig(valid)).toEqual({
      databaseUrl: valid.DATABASE_URL,
      jwtSecret: valid.JWT_SECRET,
      port: 3000,
      bcryptCost: 12,
    });
  });

  it('accepts a chosen port and bcrypt cost', () => {
    expect(loadConfig({ ...valid, PORT: '8080', BCRYPT_COST: '10' })).toMatchObject({
      port: 8080,
      bcryptCost: 10,
    });
  });

  it.each([
    ['DATABASE_URL', { DATABASE_URL: undefined }],
    ['DATABASE_URL', { DATABASE_URL: 'mysql://somewhere/db' }],
    ['JWT_SECRET', { JWT_SECRET: undefined }],
    ['JWT_SECRET', { JWT_SECRET: 'change-me' }],
    ['PORT', { PORT: 'abc' }],
    ['PORT', { PORT: '70000' }],
    ['BCRYPT_COST', { BCRYPT_COST: '4' }],
  ])('refuses to start when %s is unusable', (name, change) => {
    expect(() => loadConfig({ ...valid, ...change })).toThrow(name);
  });

  it('names every bad variable without repeating any value', () => {
    const load = () => loadConfig({ DATABASE_URL: 'mysql://u:hunter2@h/db', JWT_SECRET: 'tiny' });

    expect(load).toThrow(/DATABASE_URL[\s\S]*JWT_SECRET/);
    expect(load).toThrow(
      expect.objectContaining({
        message: expect.not.stringMatching(/hunter2|tiny/) as string,
      }),
    );
  });
});
