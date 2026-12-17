import { ZodError, z } from 'zod';
import { badUserInput } from './errors.js';

export const optionalSearchTextSchema = z
  .string()
  .trim()
  .max(150)
  .transform((value) => value || undefined)
  .optional();

/**
 * Validates input against a Zod schema and maps validation issues to BAD_USER_INPUT.
 */
export function parseInput<T>(schema: z.ZodType<T>, value: unknown, fallbackMessage: string): T {
  try {
    return schema.parse(value);
  } catch (error) {
    if (error instanceof ZodError) {
      throw badUserInput(error.issues[0]?.message ?? fallbackMessage);
    }
    throw error;
  }
}
