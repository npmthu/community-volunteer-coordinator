import { z } from 'zod';
import { optionalSearchTextSchema } from '../../lib/validation.js';

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, 'Date must be a valid YYYY-MM-DD value.');

export const eventSearchSchema = z
  .object({
    search: optionalSearchTextSchema,
    status: z.enum(['DRAFT', 'UPCOMING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']).optional(),
    categoryId: z.number().int().positive().optional(),
    location: optionalSearchTextSchema,
    startDateFrom: dateSchema.optional(),
    startDateTo: dateSchema.optional(),
    endDateFrom: dateSchema.optional(),
    endDateTo: dateSchema.optional(),
    page: z.number().int().positive().default(1),
    limit: z.number().int().positive().max(100).default(20),
    sortField: z.enum(['TITLE', 'START_DATE', 'CREATED_AT']).default('START_DATE'),
    sortDirection: z.enum(['ASC', 'DESC']).default('ASC'),
  })
  .refine(
    (value) =>
      value.startDateFrom === undefined ||
      value.startDateTo === undefined ||
      value.startDateFrom <= value.startDateTo,
    { message: 'startDateFrom must be on or before startDateTo.', path: ['startDateFrom'] },
  )
  .refine(
    (value) =>
      value.endDateFrom === undefined ||
      value.endDateTo === undefined ||
      value.endDateFrom <= value.endDateTo,
    { message: 'endDateFrom must be on or before endDateTo.', path: ['endDateFrom'] },
  );

export type EventSearch = z.infer<typeof eventSearchSchema>;
