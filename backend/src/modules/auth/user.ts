export type Role = 'USER' | 'ADMIN';

/** A user exactly as stored, including the password hash. Never send this to a client. */
export interface UserRecord {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: Role;
  createdAt: Date;
}

/** The user fields that are safe to return from the API. */
export type PublicUser = Omit<UserRecord, 'passwordHash'>;
