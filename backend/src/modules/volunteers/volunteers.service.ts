import type { PrismaClient } from '@prisma/client';
import { ZodError } from 'zod';
import type { VolunteerGender, VolunteerStatus } from '../../generated/resolver-types.js';
import { badUserInput } from '../../lib/errors.js';
import { createVolunteersRepository } from './volunteers.repository.js';
import { volunteerSearchSchema } from './volunteers.validation.js';

export interface VolunteerSearchInput {
  filter?: {
    search?: string | null;
    status?: 'ACTIVE' | 'INACTIVE' | null;
    isAvailable?: boolean | null;
    location?: string | null;
    gender?: 'MALE' | 'FEMALE' | 'OTHER' | null;
    skillId?: number | null;
  } | null;
  page?: { page?: number | null; limit?: number | null } | null;
  sort?: { field?: 'FULL_NAME' | 'JOINED_DATE' | null; direction?: 'ASC' | 'DESC' | null } | null;
}

export function createVolunteersService(prisma: PrismaClient) {
  const repository = createVolunteersRepository(prisma);

  return {
    async list(input: VolunteerSearchInput = {}) {
      let filters;
      try {
        filters = volunteerSearchSchema.parse({
          search: input.filter?.search ?? undefined,
          status: input.filter?.status ?? undefined,
          isAvailable: input.filter?.isAvailable ?? undefined,
          location: input.filter?.location ?? undefined,
          gender: input.filter?.gender ?? undefined,
          skillId: input.filter?.skillId ?? undefined,
          page: input.page?.page ?? undefined,
          limit: input.page?.limit ?? undefined,
          sortField: input.sort?.field ?? undefined,
          sortDirection: input.sort?.direction ?? undefined,
        });
      } catch (error) {
        if (error instanceof ZodError) {
          throw badUserInput(error.issues[0]?.message ?? 'Invalid volunteer search input.');
        }
        throw error;
      }

      const result = await repository.list(filters);
      return {
        ...result,
        items: result.items.map((volunteer) => ({
          id: volunteer.id,
          fullName: volunteer.fullName,
          email: volunteer.email,
          phone: volunteer.phone,
          status: volunteer.status as unknown as VolunteerStatus,
          location: volunteer.location,
          gender: volunteer.gender as unknown as VolunteerGender | null,
          isAvailable: volunteer.isAvailable,
          joinedDate: volunteer.joinedDate.toISOString().slice(0, 10),
          skills: volunteer.volunteerSkills
            .map(({ skill }) => ({ id: skill.id, name: skill.skillName }))
            .sort((left, right) => left.name.localeCompare(right.name)),
        })),
        page: filters.page,
        limit: filters.limit,
        hasMore: filters.page * filters.limit < result.totalCount,
      };
    },
  };
}
