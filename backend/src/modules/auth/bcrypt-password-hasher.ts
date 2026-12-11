import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import type { PasswordHasher } from './password-hasher.js';

/** Hashes passwords with bcrypt using the given cost factor. Each hash gets its own random salt. */
export class BcryptPasswordHasher implements PasswordHasher {
  /**
   * Made on first use, with this hasher's own cost and from random bytes that are never kept, so
   * checking an unknown account costs the same as checking a real one, and nothing can match it.
   */
  private dummyHash: Promise<string> | undefined;

  constructor(private readonly cost: number) {}

  hash(plainTextPassword: string): Promise<string> {
    return bcrypt.hash(plainTextPassword, this.cost);
  }

  async verify(plainTextPassword: string, passwordHash: string | null): Promise<boolean> {
    if (passwordHash === null) {
      await bcrypt.compare(plainTextPassword, await this.getDummyHash());
      return false;
    }
    return bcrypt.compare(plainTextPassword, passwordHash);
  }

  private getDummyHash(): Promise<string> {
    this.dummyHash ??= bcrypt.hash(randomBytes(32).toString('hex'), this.cost);
    return this.dummyHash;
  }
}
