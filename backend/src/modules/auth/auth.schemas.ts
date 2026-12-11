import { z } from 'zod';

const MIN_PASSWORD_LENGTH = 8;
/** bcrypt only uses the first 72 bytes of a password, so longer ones would be silently truncated. */
const MAX_PASSWORD_BYTES = 72;

/** Trimmed and lower-cased, so it matches how emails are stored whichever way it is typed. */
const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());

/** Adds the bcrypt length limit to a password schema. The password itself is never altered. */
const withinBcryptLimit = (password: z.ZodString) =>
  password.refine((value) => Buffer.byteLength(value, 'utf8') <= MAX_PASSWORD_BYTES, {
    message: `Must be at most ${MAX_PASSWORD_BYTES} bytes`,
  });

/**
 * What a client must send to register. Strict: unknown fields such as `role` are rejected
 * rather than ignored, so nobody can attempt to register as an admin.
 */
export const registerSchema = z.strictObject({
  name: z.string().trim().min(1).max(100),
  email: emailSchema,
  password: withinBcryptLimit(z.string().min(MIN_PASSWORD_LENGTH)),
});

export type RegisterInput = z.output<typeof registerSchema>;

/**
 * What a client must send to log in. Unlike registration it does not enforce the minimum
 * length, so a later change to the password policy cannot lock existing users out. The upper
 * limit still applies: nothing longer can have been registered, and it avoids hashing huge input.
 */
export const loginSchema = z.strictObject({
  email: emailSchema,
  password: withinBcryptLimit(z.string().min(1)),
});

export type LoginInput = z.output<typeof loginSchema>;
