import { describe, expect, it } from 'vitest';
import { toSafeNumber } from './safe-number.js';

describe('toSafeNumber', () => {
  it.each([
    [0n, 0],
    [100_000n, 100_000],
    [-5n, -5],
    // Largest possible booking total: maximum price times maximum tickets
    [100_000_000_000_000n, 100_000_000_000_000],
    [BigInt(Number.MAX_SAFE_INTEGER), Number.MAX_SAFE_INTEGER],
  ])('converts %s to the number %s', (input, expected) => {
    expect(toSafeNumber(input)).toBe(expected);
  });

  it.each([BigInt(Number.MAX_SAFE_INTEGER) + 1n, BigInt(Number.MIN_SAFE_INTEGER) - 1n])(
    'throws a RangeError for %s because it cannot be represented exactly',
    (input) => {
      expect(() => toSafeNumber(input)).toThrow(RangeError);
    },
  );

  it('produces a value that JSON can serialise, unlike a raw bigint', () => {
    const total = 100_000_000_000_000n;

    expect(() => JSON.stringify({ total })).toThrow(TypeError);
    expect(JSON.stringify({ total: toSafeNumber(total) })).toBe('{"total":100000000000000}');
  });
});
