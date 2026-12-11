import bcrypt from 'bcryptjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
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

  describe('verify', () => {
    it('accepts the correct password for a hash made by this hasher', async () => {
      const hash = await hasher.hash(password);

      expect(await hasher.verify(password, hash)).toBe(true);
    });

    it('rejects a wrong password', async () => {
      const hash = await hasher.hash(password);

      expect(await hasher.verify('a-different-password', hash)).toBe(false);
    });

    it('rejects everything when there is no hash, as for an unknown account', async () => {
      expect(await hasher.verify(password, null)).toBe(false);
    });

    it('rejects, without throwing, a stored value that is not a valid bcrypt hash', async () => {
      expect(await hasher.verify(password, 'not-a-bcrypt-hash')).toBe(false);
    });

    it('accepts a hash produced elsewhere, such as by the bcryptjs library directly', async () => {
      const foreignHash = await bcrypt.hash(password, 4);

      expect(await hasher.verify(password, foreignHash)).toBe(true);
    });
  });

  describe('verify with no stored hash (an unknown account)', () => {
    afterEach(() => vi.restoreAllMocks());

    /** The hashes bcrypt was asked to compare against, so we can inspect the dummy. */
    function spyOnComparedHashes() {
      const compare = vi.spyOn(bcrypt, 'compare');
      return () => compare.mock.calls.map(([, hash]) => hash);
    }

    it('does the same work as for a real account: a dummy hash with the configured cost', async () => {
      const comparedHashes = spyOnComparedHashes();

      await new BcryptPasswordHasher(5).verify(password, null);

      expect(comparedHashes()).toHaveLength(1);
      expect(bcrypt.getRounds(comparedHashes()[0] ?? '')).toBe(5);
    });

    it('follows the configured cost rather than a fixed one', async () => {
      const comparedHashes = spyOnComparedHashes();

      await new BcryptPasswordHasher(4).verify(password, null);
      await new BcryptPasswordHasher(6).verify(password, null);

      expect(comparedHashes().map((hash) => bcrypt.getRounds(hash))).toEqual([4, 6]);
    });

    it('reuses one dummy hash instead of hashing again on every attempt', async () => {
      const comparedHashes = spyOnComparedHashes();
      const costlyHasher = new BcryptPasswordHasher(4);

      await costlyHasher.verify(password, null);
      await costlyHasher.verify('another-attempt', null);

      const [first, second] = comparedHashes();
      expect(first).toBeDefined();
      expect(first).toBe(second);
    });

    it('uses a random dummy per hasher, so it is not a hard-coded value in the source', async () => {
      const comparedHashes = spyOnComparedHashes();

      await new BcryptPasswordHasher(4).verify(password, null);
      await new BcryptPasswordHasher(4).verify(password, null);

      const [first, second] = comparedHashes();
      expect(first).not.toBe(second);
    });

    it('never accepts a password, even the one the dummy was made from', async () => {
      const comparedHashes = spyOnComparedHashes();
      const unknownAccountHasher = new BcryptPasswordHasher(4);

      await unknownAccountHasher.verify(password, null);
      const dummyHash = comparedHashes()[0] ?? '';

      // Whatever the dummy was hashed from, verify() must say no
      expect(dummyHash).toMatch(/^\$2[aby]\$04\$/);
      expect(await unknownAccountHasher.verify('', null)).toBe(false);
      expect(await unknownAccountHasher.verify(password, null)).toBe(false);
    });
  });
});
