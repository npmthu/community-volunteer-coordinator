import { ZodError, z } from 'zod';
import { badUserInput } from '../../lib/errors.js';

export const shiftIdSchema = z.number().int().positive('Shift ID must be a positive integer.');

export const cancelNoteSchema = z
  .string()
  .trim()
  .max(500, 'Cancellation note must be 500 characters or fewer.')
  .nullable()
  .optional()
  .transform((value) => (value ? value : null));

function parseWithBadUserInput<T>(
  schema: z.ZodType<T>,
  value: unknown,
  fallbackMessage: string,
): T {
  try {
    return schema.parse(value);
  } catch (error) {
    if (error instanceof ZodError) {
      throw badUserInput(error.issues[0]?.message ?? fallbackMessage);
    }
    throw error;
  }
}

export function validateShiftId(shiftId: number): number {
  return parseWithBadUserInput(shiftIdSchema, shiftId, 'Invalid shift ID.');
}

export function validateCancelNote(note: string | null | undefined): string | null {
  return parseWithBadUserInput(cancelNoteSchema, note, 'Invalid cancellation note.');
}
