/** One-way password hashing, behind an interface so the cost factor and algorithm are swappable. */
export interface PasswordHasher {
  hash(plainTextPassword: string): Promise<string>;
}
