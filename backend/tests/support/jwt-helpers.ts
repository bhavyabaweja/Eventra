import jwt from 'jsonwebtoken';

const encode = (value: unknown): string => Buffer.from(JSON.stringify(value)).toString('base64url');

/** Replaces claims in a token's payload but keeps the old signature, as an attacker would. */
export function tamperWithPayload(token: string, changes: Record<string, unknown>): string {
  const [header, payload, signature] = token.split('.') as [string, string, string];
  const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as object;
  return `${header}.${encode({ ...claims, ...changes })}.${signature}`;
}

/** Keeps header and payload but corrupts the signature. */
export function tamperWithSignature(token: string): string {
  const flipped = token.endsWith('A') ? 'B' : 'A';
  return `${token.slice(0, -1)}${flipped}`;
}

/** A token claiming `alg: none`, i.e. with no signature at all. */
export function unsignedToken(claims: Record<string, unknown>): string {
  return `${encode({ alg: 'none', typ: 'JWT' })}.${encode(claims)}.`;
}

/**
 * Signs exactly the given claims, adding none of its own (no automatic iat), so tests can
 * build tokens that lack a claim or use a different algorithm.
 */
export function signClaims(
  secret: string,
  claims: Record<string, unknown>,
  algorithm: 'HS256' | 'HS384' | 'HS512' = 'HS256',
): string {
  // Claims set to undefined are left out entirely, which is how tests make a claim "missing"
  const present = Object.fromEntries(Object.entries(claims).filter(([, v]) => v !== undefined));
  return jwt.sign(present, secret, { algorithm, noTimestamp: true });
}
