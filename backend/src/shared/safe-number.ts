/**
 * Converts a database BIGINT (a JavaScript bigint) to a number that can be serialised to JSON.
 * Throws a RangeError instead of silently losing precision.
 */
export function toSafeNumber(_value: bigint): number {
  throw new Error('not implemented');
}
