import { z } from 'zod';
import { optionalSearchTextSchema, parseInput } from '../../lib/validation.js';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidPastOrTodayIsoDate(value: string): boolean {
  if (!ISO_DATE_REGEX.test(value)) return false;

  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() + 1 !== month ||
    parsed.getUTCDate() !== day
  ) {
    return false;
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  return value <= todayIso;
}

export const volunteerSearchSchema = z.object({
  search: optionalSearchTextSchema,
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  isAvailable: z.boolean().optional(),
  location: optionalSearchTextSchema,
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
  skillId: z.number().int().positive().optional(),
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(100).default(20),
  sortField: z.enum(['FULL_NAME', 'JOINED_DATE']).default('FULL_NAME'),
  sortDirection: z.enum(['ASC', 'DESC']).default('ASC'),
});

export type VolunteerSearch = z.infer<typeof volunteerSearchSchema>;

export const volunteerListInputSchema = z.object({
  search: optionalSearchTextSchema,
  location: z
    .string()
    .trim()
    .max(150)
    .transform((v) => (v && v.toUpperCase() !== 'ALL' ? v : undefined))
    .optional(),
  skillId: z.number().int().positive().optional(),
  accountStatus: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  page: z.number().int().min(1, 'Page must be >= 1').default(1),
  pageSize: z.number().int().min(1, 'Page size must be >= 1').max(100).default(10),
});

export type VolunteerListInput = z.infer<typeof volunteerListInputSchema>;

export const volunteerIdSchema = z.number().int().positive('Invalid volunteer ID');

export const createVolunteerInputSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required').max(100),
  email: z.string().trim().toLowerCase().email('Invalid email address').max(254),
  phone: z.string().trim().max(20).optional().nullable(),
  dateOfBirth: z
    .string()
    .trim()
    .optional()
    .nullable()
    .refine(
      (val) => !val || isValidPastOrTodayIsoDate(val),
      'Date of birth must be a valid YYYY-MM-DD date and cannot be in the future',
    ),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional().nullable(),
  location: z.string().trim().max(150).optional().nullable(),
  skillIds: z
    .array(z.number().int().positive())
    .transform((ids) => Array.from(new Set(ids)))
    .optional(),
});

export type CreateVolunteerInput = z.infer<typeof createVolunteerInputSchema>;

export const validateVolunteerListInput = (raw: unknown) =>
  parseInput(volunteerListInputSchema, raw ?? {}, 'Invalid volunteer list input.');

export const validateVolunteerId = (raw: unknown) =>
  parseInput(volunteerIdSchema, raw, 'Invalid volunteer ID.');

export const validateCreateVolunteerInput = (raw: unknown) =>
  parseInput(createVolunteerInputSchema, raw, 'Invalid volunteer input.');
