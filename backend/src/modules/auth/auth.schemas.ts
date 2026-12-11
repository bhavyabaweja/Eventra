import { z } from 'zod';

const MIN_PASSWORD_LENGTH = 8;
/** bcrypt only uses the first 72 bytes of a password, so longer ones would be silently truncated. */
const MAX_PASSWORD_BYTES = 72;

/**
 * What a client must send to register. Strict: unknown fields such as `role` are rejected
 * rather than ignored, so nobody can attempt to register as an admin.
 * Name and email are trimmed and the email lower-cased; the password is never altered.
 */
export const registerSchema = z.strictObject({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH)
    .refine((password) => Buffer.byteLength(password, 'utf8') <= MAX_PASSWORD_BYTES, {
      message: `Must be at most ${MAX_PASSWORD_BYTES} bytes`,
    }),
});

export type RegisterInput = z.output<typeof registerSchema>;

/** What a client must send to log in. */
export interface LoginInput {
  email: string;
  password: string;
}

// Placeholder that accepts everything, so the validation tests fail on behaviour, not on imports.
export const loginSchema = z.custom<LoginInput>(() => true);
