import { parseWith } from '../../shared/validation.js';
import { registerSchema } from './auth.schemas.js';
import type { PasswordHasher } from './password-hasher.js';
import type { UserRepository } from './user.repository.js';

export interface SeedAdminDependencies {
  users: UserRepository;
  passwordHasher: PasswordHasher;
}

export type SeedAdminResult = 'created' | 'already-exists';

/**
 * Creates the admin account. This is the only way an admin comes into being.
 * Safe to run repeatedly: an existing admin is left exactly as it is.
 * @throws if the email belongs to a regular user. Anyone can register any address, so
 *   promoting that account would hand admin rights to whoever got there first.
 */
export async function seedAdmin(
  { users, passwordHasher }: SeedAdminDependencies,
  input: unknown,
): Promise<SeedAdminResult> {
  const { name, email, password } = parseWith(registerSchema, input);

  const existing = await users.findByEmail(email);
  if (existing) {
    if (existing.role !== 'ADMIN') {
      throw new Error('That email already belongs to a regular user; choose another ADMIN_EMAIL');
    }
    return 'already-exists';
  }

  const passwordHash = await passwordHasher.hash(password);
  await users.create({ name, email, passwordHash, role: 'ADMIN' });
  return 'created';
}
