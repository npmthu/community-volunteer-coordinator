import { z } from 'zod';

export const volunteerSearchSchema = z.object({
  search: z.string().trim().max(150).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  isAvailable: z.boolean().optional(),
  location: z.string().trim().max(150).optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
  skillId: z.number().int().positive().optional(),
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(100).default(20),
  sortField: z.enum(['FULL_NAME', 'JOINED_DATE']).default('FULL_NAME'),
  sortDirection: z.enum(['ASC', 'DESC']).default('ASC'),
});

export type VolunteerSearch = z.infer<typeof volunteerSearchSchema>;
