import { describe, expect, it } from 'vitest';
import { registerSchema } from './auth.schemas.js';

const valid = { name: 'Alice Example', email: 'alice@example.com', password: 'Correct-Horse-9' };

/** Paths of every validation issue, e.g. ['email', 'password']. */
function failedFields(input: unknown): string[] {
  const result = registerSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join('.'));
}

describe('registerSchema', () => {
  describe('valid input', () => {
    it('accepts a well-formed registration', () => {
      expect(registerSchema.safeParse(valid)).toMatchObject({ success: true, data: valid });
    });

    it('trims the name and trims and lower-cases the email', () => {
      const result = registerSchema.safeParse({
        name: '  Alice Example  ',
        email: '  Alice.Example@EXAMPLE.com ',
        password: valid.password,
      });

      expect(result).toMatchObject({
        success: true,
        data: { name: 'Alice Example', email: 'alice.example@example.com' },
      });
    });

    it('never alters the password, including surrounding spaces', () => {
      const password = '  spaced pass phrase  ';

      expect(registerSchema.safeParse({ ...valid, password })).toMatchObject({
        success: true,
        data: { password },
      });
    });

    it.each([
      ['an 8-character password', { password: 'abcdefg8' }],
      ['a 72-byte password (the bcrypt limit)', { password: 'a'.repeat(72) }],
      ['a 100-character name', { name: 'n'.repeat(100) }],
    ])('accepts %s', (_description, overrides) => {
      expect(registerSchema.safeParse({ ...valid, ...overrides }).success).toBe(true);
    });
  });

  describe('invalid input', () => {
    it.each([
      ['a missing name', { email: valid.email, password: valid.password }, 'name'],
      ['a missing email', { name: valid.name, password: valid.password }, 'email'],
      ['a missing password', { name: valid.name, email: valid.email }, 'password'],
      ['an empty name', { ...valid, name: '' }, 'name'],
      ['a whitespace-only name', { ...valid, name: '   ' }, 'name'],
      ['a name over 100 characters', { ...valid, name: 'n'.repeat(101) }, 'name'],
      ['an email with no @', { ...valid, email: 'alice.example.com' }, 'email'],
      ['an email with no domain', { ...valid, email: 'alice@' }, 'email'],
      ['an email with spaces inside', { ...valid, email: 'al ice@example.com' }, 'email'],
      [
        'an email over 254 characters',
        { ...valid, email: `${'a'.repeat(250)}@example.com` },
        'email',
      ],
      ['a 7-character password', { ...valid, password: 'abcdef7' }, 'password'],
      ['a password over 72 bytes', { ...valid, password: 'a'.repeat(73) }, 'password'],
      // 25 characters but 75 bytes in UTF-8; bcrypt would silently ignore the last bytes
      [
        'a short password of multi-byte characters over 72 bytes',
        { ...valid, password: '€'.repeat(25) },
        'password',
      ],
      ['a numeric name', { ...valid, name: 123 }, 'name'],
      ['a null email', { ...valid, email: null }, 'email'],
      ['an array password', { ...valid, password: ['Correct-Horse-9'] }, 'password'],
    ])('rejects %s', (_description, input, field) => {
      expect(failedFields(input)).toContain(field);
    });

    it.each([null, undefined, 'a string', 42, []])('rejects the non-object input %j', (input) => {
      expect(registerSchema.safeParse(input).success).toBe(false);
    });
  });

  describe('admin self-registration', () => {
    it.each([
      ['role ADMIN', { role: 'ADMIN' }],
      ['role admin in lower case', { role: 'admin' }],
      ['role USER', { role: 'USER' }],
      ['isAdmin true', { isAdmin: true }],
    ])('rejects unknown fields instead of ignoring them: %s', (_description, extra) => {
      const result = registerSchema.safeParse({ ...valid, ...extra });

      expect(result.success).toBe(false);
      expect(result.error?.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            code: 'unrecognized_keys',
            keys: Object.keys(extra),
          }),
        ]),
      );
    });
  });
});
