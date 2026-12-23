import type { PrismaClient } from '@prisma/client';
import { notFound } from '../../lib/errors.js';
import { mapVolunteerListItem, mapVolunteerProfile } from './volunteers.mapper.js';
import { createVolunteersReadRepository } from './volunteers.read.repo.js';
import { validateVolunteerId, validateVolunteerListInput } from './volunteers.validation.js';

export function createVolunteersQueryService(prisma: PrismaClient) {
  const repo = createVolunteersReadRepository(prisma);

  return {
    async getMyVolunteers(coordinatorId: number, rawInput: unknown) {
      const input = validateVolunteerListInput(rawInput);
      const { items, totalCount, tabCounts } = await repo.findMyVolunteers(coordinatorId, input);

      return {
        items: items.map((row) => mapVolunteerListItem(row, coordinatorId)),
        totalCount,
        page: input.page,
        pageSize: input.pageSize,
        totalPages: totalCount === 0 ? 0 : Math.ceil(totalCount / input.pageSize),
        tabCounts,
      };
    },

    async getAllVolunteers(coordinatorId: number, rawInput: unknown) {
      const input = validateVolunteerListInput(rawInput);
      const { items, totalCount, tabCounts } = await repo.findAllVolunteers(coordinatorId, input);

      return {
        items: items.map((row) => mapVolunteerListItem(row, coordinatorId)),
        totalCount,
        page: input.page,
        pageSize: input.pageSize,
        totalPages: totalCount === 0 ? 0 : Math.ceil(totalCount / input.pageSize),
        tabCounts,
      };
    },

    async getVolunteerProfile(coordinatorId: number, rawVolunteerId: unknown) {
      const volunteerId = validateVolunteerId(rawVolunteerId);
      const row = await repo.findVolunteerById(volunteerId, coordinatorId);

      if (!row) {
        throw notFound('Volunteer not found.');
      }

      return mapVolunteerProfile(row, coordinatorId);
    },

    async getFilterOptions() {
      return repo.getFilterOptions();
    },
  };
}
