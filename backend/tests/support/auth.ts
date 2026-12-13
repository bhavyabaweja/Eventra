import { JwtTokenIssuer } from '../../src/modules/auth/jwt-token-issuer.js';
import type { Clock } from '../../src/shared/clock.js';
import type { PrismaClient } from '../../src/shared/database.js';
import { userData } from './factories.js';
import { TEST_JWT_SECRET } from './test-app.js';

/** Creates a stored user with the given role and an Authorization header value for them. */
export async function signInAs(database: PrismaClient, role: 'USER' | 'ADMIN', clock: Clock) {
  const user = await database.user.create({ data: userData({ role }) });
  const token = new JwtTokenIssuer({ secret: TEST_JWT_SECRET, clock }).issue({ id: user.id, role });
  return { userId: user.id, authorization: `Bearer ${token}` };
}
