export interface ServerConfig {
  databaseUrl: string;
  jwtSecret: string;
  port: number;
  bcryptCost: number;
}

export function loadConfig(_env: Record<string, string | undefined>): ServerConfig {
  throw new Error('not implemented');
}
