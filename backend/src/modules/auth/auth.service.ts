import type { RegisterInput } from './auth.schemas.js';
import type { PasswordHasher } from './password-hasher.js';
import type { PublicUser } from './user.js';
import type { UserRepository } from './user.repository.js';

export interface AuthServiceDependencies {
  users: UserRepository;
  passwordHasher: PasswordHasher;
}

/** Authentication use cases. Knows nothing about HTTP. */
export class AuthService {
  constructor(private readonly dependencies: AuthServiceDependencies) {}

  /** Registers a new user. Always creates a regular USER; admins come from the seed script. */
  register(_input: RegisterInput): Promise<PublicUser> {
    return Promise.reject(new Error('not implemented'));
  }
}
