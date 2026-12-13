import type { PasswordHasher } from './password-hasher.js';
import type { UserRepository } from './user.repository.js';

export interface SeedAdminDependencies {
  users: UserRepository;
  passwordHasher: PasswordHasher;
}

export type SeedAdminResult = 'created' | 'already-exists';

export function seedAdmin(
  _dependencies: SeedAdminDependencies,
  _input: unknown,
): Promise<SeedAdminResult> {
  return Promise.reject(new Error('not implemented'));
}
