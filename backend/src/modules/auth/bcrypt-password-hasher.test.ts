import bcrypt from 'bcryptjs';
import { describe, expect, it } from 'vitest';
import { BcryptPasswordHasher } from './bcrypt-password-hasher.js';

const password = 'Correct-Horse-9';
const hasher = new BcryptPasswordHasher(4); // lowest cost bcryptjs allows; keeps tests fast

describe('BcryptPasswordHasher', () => {
  it('returns a bcrypt hash that is not the plaintext password', async () => {
    const hash = await hasher.hash(password);

    expect(hash).not.toContain(password);
    expect(hash).toMatch(/^\$2[aby]\$\d{2}\$.{53}$/);
  });

  it('produces a hash that bcrypt verifies against the original password only', async () => {
    const hash = await hasher.hash(password);

    expect(await bcrypt.compare(password, hash)).toBe(true);
    expect(await bcrypt.compare('a-different-password', hash)).toBe(false);
  });

  it('uses a fresh salt, so hashing the same password twice gives different hashes', async () => {
    const [first, second] = await Promise.all([hasher.hash(password), hasher.hash(password)]);

    expect(first).not.toBe(second);
  });

  it('applies the configured cost factor', async () => {
    const hash = await new BcryptPasswordHasher(5).hash(password);

    expect(hash).toMatch(/^\$2[aby]\$05\$/);
  });
});
