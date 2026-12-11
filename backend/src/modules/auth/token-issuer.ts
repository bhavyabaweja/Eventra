import type { Role } from './user.js';

/** Creates the access token a client sends on later requests. */
export interface TokenIssuer {
  issue(subject: { id: string; role: Role }): string;
}
