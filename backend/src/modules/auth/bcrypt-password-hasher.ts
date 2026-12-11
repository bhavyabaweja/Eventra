import bcrypt from 'bcryptjs';
import type { PasswordHasher } from './password-hasher.js';

/** Hashes passwords with bcrypt using the given cost factor. Each hash gets its own random salt. */
export class BcryptPasswordHasher implements PasswordHasher {
  constructor(private readonly cost: number) {}

  hash(plainTextPassword: string): Promise<string> {
    return bcrypt.hash(plainTextPassword, this.cost);
  }
}
