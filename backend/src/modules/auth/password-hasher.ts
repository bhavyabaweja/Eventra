/** One-way password hashing, behind an interface so the cost factor and algorithm are swappable. */
export interface PasswordHasher {
  hash(plainTextPassword: string): Promise<string>;

  /**
   * Checks a password against a stored hash. Pass `null` when there is no hash to check
   * against (an unknown account): it then does the same amount of work and returns false, so
   * response time does not reveal whether an account exists.
   */
  verify(plainTextPassword: string, passwordHash: string | null): Promise<boolean>;
}
