import { describe, expect, it } from 'vitest';
import { loginSchema } from './auth.schemas.js';

const valid = { email: 'alice@example.com', password: 'Correct-Horse-9' };

/** Paths of every validation issue, e.g. ['email', 'password']. */
function failedFields(input: unknown): string[] {
  const result = loginSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join('.'));
}

describe('loginSchema', () => {
  describe('valid input', () => {
    it('accepts well-formed credentials', () => {
      expect(loginSchema.safeParse(valid)).toMatchObject({ success: true, data: valid });
    });

    it('trims and lower-cases the email, matching how registration stores it', () => {
      const result = loginSchema.safeParse({ ...valid, email: '  Alice@EXAMPLE.com ' });

      expect(result).toMatchObject({ success: true, data: { email: 'alice@example.com' } });
    });

    it('never alters the password, including surrounding spaces', () => {
      const password = '  spaced pass phrase  ';

      expect(loginSchema.safeParse({ ...valid, password })).toMatchObject({
        success: true,
        data: { password },
      });
    });

    it('does not apply the registration length rule, so older shorter passwords can still log in', () => {
      expect(loginSchema.safeParse({ ...valid, password: 'x' }).success).toBe(true);
    });

    it('accepts a 72-byte password, the longest one registration allows', () => {
      expect(loginSchema.safeParse({ ...valid, password: 'a'.repeat(72) }).success).toBe(true);
    });
  });

  describe('invalid input', () => {
    it.each([
      ['a missing email', { password: valid.password }, 'email'],
      ['a missing password', { email: valid.email }, 'password'],
      ['an empty password', { ...valid, password: '' }, 'password'],
      ['an email with no @', { ...valid, email: 'alice.example.com' }, 'email'],
      ['an empty email', { ...valid, email: '' }, 'email'],
      [
        'an email over 254 characters',
        { ...valid, email: `${'a'.repeat(250)}@example.com` },
        'email',
      ],
      // Longer than registration allows, so it can never match; reject before hashing a huge input
      ['a password over 72 bytes', { ...valid, password: 'a'.repeat(73) }, 'password'],
      ['a numeric email', { ...valid, email: 123 }, 'email'],
      ['a null password', { ...valid, password: null }, 'password'],
      ['an object password', { ...valid, password: { $ne: '' } }, 'password'],
    ])('rejects %s', (_description, input, field) => {
      expect(failedFields(input)).toContain(field);
    });

    it.each([null, undefined, 'a string', 42, []])('rejects the non-object input %j', (input) => {
      expect(loginSchema.safeParse(input).success).toBe(false);
    });

    it.each([
      ['role', { role: 'ADMIN' }],
      ['isAdmin', { isAdmin: true }],
      ['rememberMe', { rememberMe: true }],
    ])('rejects the unknown field %s instead of ignoring it', (_name, extra) => {
      const result = loginSchema.safeParse({ ...valid, ...extra });

      expect(result.success).toBe(false);
      expect(result.error?.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: 'unrecognized_keys', keys: Object.keys(extra) }),
        ]),
      );
    });
  });
});
