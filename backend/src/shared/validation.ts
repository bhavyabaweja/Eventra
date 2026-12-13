import { z } from 'zod';
import { ValidationError, type ValidationDetail } from './errors.js';

/** Turns Zod issues into one { field, message } entry per offending field. */
function toDetails(issues: z.core.$ZodIssue[]): ValidationDetail[] {
  return issues.flatMap((issue): ValidationDetail[] => {
    if (issue.code === 'unrecognized_keys') {
      return issue.keys.map((key) => ({ field: key, message: 'Unknown field' }));
    }
    // An empty path means the body itself is wrong, for example missing or not an object.
    return [{ field: issue.path.join('.') || 'body', message: issue.message }];
  });
}

/**
 * Checks an id taken from the URL. Something that is not a UUID cannot name any record, so it is
 * reported as not found instead of reaching the database.
 */
export function requireId(value: unknown, notFound: () => Error): string {
  const result = z.guid().safeParse(value);
  if (!result.success) {
    throw notFound();
  }
  return result.data;
}

/**
 * Validates untrusted input against a schema and returns the parsed (normalised) value.
 * The messages never contain the submitted values, so secrets such as passwords cannot leak.
 * @throws ValidationError listing every invalid field.
 */
export function parseWith<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new ValidationError(toDetails(result.error.issues));
  }
  return result.data;
}
