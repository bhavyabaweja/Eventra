import { z } from 'zod';
import { MIN_SECRET_LENGTH } from './modules/auth/jwt-token-issuer.js';

export interface ServerConfig {
  databaseUrl: string;
  jwtSecret: string;
  port: number;
  bcryptCost: number;
}

const environmentSchema = z.object({
  DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, 'must be a postgresql:// URL'),
  JWT_SECRET: z.string().min(MIN_SECRET_LENGTH, `must be at least ${MIN_SECRET_LENGTH} characters`),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  BCRYPT_COST: z.coerce.number().int().min(10).max(15).default(12),
});

/**
 * Reads and validates the environment once, at startup, so a misconfigured server never runs.
 * The error names each bad variable but never repeats a value, since several are secrets.
 */
export function loadConfig(env: Record<string, string | undefined>): ServerConfig {
  const result = environmentSchema.safeParse(env);
  if (!result.success) {
    const problems = result.error.issues.map(
      (issue) => `  ${issue.path.join('.')}: ${issue.message}`,
    );
    throw new Error(`Invalid configuration:\n${problems.join('\n')}`);
  }
  return {
    databaseUrl: result.data.DATABASE_URL,
    jwtSecret: result.data.JWT_SECRET,
    port: result.data.PORT,
    bcryptCost: result.data.BCRYPT_COST,
  };
}
