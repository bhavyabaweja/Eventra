import { z } from 'zod';

/** What a client must send to register. Role is deliberately not an input. */
export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

// Placeholder that accepts everything, so the validation tests fail on behaviour, not on imports.
export const registerSchema = z.custom<RegisterInput>(() => true);
