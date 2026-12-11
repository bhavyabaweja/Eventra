import { ConflictError } from '../../shared/errors.js';
import type { Role, UserRecord } from './user.js';

export interface NewUser {
  email: string;
  name: string;
  passwordHash: string;
  role: Role;
}

/** Thrown by a repository when a user with the same email already exists. */
export class EmailAlreadyRegisteredError extends ConflictError {
  constructor() {
    super('EMAIL_ALREADY_REGISTERED', 'A user with this email address already exists');
    this.name = 'EmailAlreadyRegisteredError';
  }
}

/** Data access for users. Narrow on purpose: it only grows when a feature needs more. */
export interface UserRepository {
  /**
   * Stores a new user.
   * @throws EmailAlreadyRegisteredError if the email is taken, decided atomically by the
   *   database's unique index so concurrent registrations cannot both succeed.
   */
  create(user: NewUser): Promise<UserRecord>;

  /** Finds a user by their (already normalised) email, or returns null if there is none. */
  findByEmail(email: string): Promise<UserRecord | null>;
}
