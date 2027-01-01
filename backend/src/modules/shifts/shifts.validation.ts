import { z } from 'zod';
import { badUserInput } from '../../lib/errors.js';

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, 'Invalid date.');

const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

export const createShiftSchema = z
  .object({
    shiftName: z.string().trim().min(1).max(100),
    shiftDate: dateSchema,
    startTime: timeSchema,
    endTime: timeSchema,
    quota: z.number().int().min(1),
    description: z.string().max(1000).nullable().optional(),
    expRequired: z.boolean().optional(),
    skillIds: z
      .array(z.number().int().positive())
      .transform((ids) => [...new Set(ids)])
      .optional(),
  })
  .refine((value) => value.endTime > value.startTime, {
    message: 'endTime must be later than startTime.',
    path: ['endTime'],
  });

export function validateShiftRange(values: {
  shiftName: string;
  shiftDate: string;
  startTime: string;
  endTime: string;
  quota: number;
  description?: string | null;
  expRequired: boolean;
  skillIds?: number[];
}) {
  const shift = createShiftSchema.parse(values);
  if (shift.skillIds && shift.skillIds.length > 3) {
    throw badUserInput('A shift can require at most 3 skills.', 'TOO_MANY_SKILLS');
  }
  return shift;
}
