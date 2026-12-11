import type { PasswordHasher } from './password-hasher.js';

/** Hashes passwords with bcrypt using the given cost factor. */
export class BcryptPasswordHasher implements PasswordHasher {
  constructor(private readonly cost: number) {}

  hash(_plainTextPassword: string): Promise<string> {
    return Promise.reject(new Error('not implemented'));
  }
}
