/**
 * Converts a database BIGINT (a JavaScript bigint) to a number that can be serialised to JSON.
 * Throws a RangeError instead of silently losing precision.
 */
export function toSafeNumber(value: bigint): number {
  if (value > BigInt(Number.MAX_SAFE_INTEGER) || value < BigInt(Number.MIN_SAFE_INTEGER)) {
    throw new RangeError(`${value} cannot be represented exactly as a JavaScript number`);
  }
  return Number(value);
}
