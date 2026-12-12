import type { PrismaClient } from '@prisma/client';
import { ZodError } from 'zod';
import type { EventStatus } from '../../generated/resolver-types.js';
import { badUserInput } from '../../lib/errors.js';
import { createEventsRepository } from './events.repository.js';
import { eventSearchSchema } from './events.validation.js';

export interface EventSearchInput {
  filter?: {
    search?: string | null;
    status?: 'DRAFT' | 'UPCOMING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | null;
    categoryId?: number | null;
    location?: string | null;
    startDateFrom?: string | null;
    startDateTo?: string | null;
  } | null;
  page?: { page?: number | null; limit?: number | null } | null;
  sort?: {
    field?: 'TITLE' | 'START_DATE' | 'CREATED_AT' | null;
    direction?: 'ASC' | 'DESC' | null;
  } | null;
}

export function createEventsService(prisma: PrismaClient) {
  const repository = createEventsRepository(prisma);

  return {
    async list(input: EventSearchInput = {}) {
      let filters;
      try {
        filters = eventSearchSchema.parse({
          search: input.filter?.search ?? undefined,
          status: input.filter?.status ?? undefined,
          categoryId: input.filter?.categoryId ?? undefined,
          location: input.filter?.location ?? undefined,
          startDateFrom: input.filter?.startDateFrom ?? undefined,
          startDateTo: input.filter?.startDateTo ?? undefined,
          page: input.page?.page ?? undefined,
          limit: input.page?.limit ?? undefined,
          sortField: input.sort?.field ?? undefined,
          sortDirection: input.sort?.direction ?? undefined,
        });
      } catch (error) {
        if (error instanceof ZodError) {
          throw badUserInput(error.issues[0]?.message ?? 'Invalid event search input.');
        }
        throw error;
      }

      const result = await repository.list(filters);
      return {
        ...result,
        items: result.items.map((event) => ({
          ...event,
          status: event.status as unknown as EventStatus,
          startDate: event.startDate.toISOString().slice(0, 10),
          endDate: event.endDate.toISOString().slice(0, 10),
          category: { id: event.category.id, name: event.category.categoryName },
        })),
        page: filters.page,
        limit: filters.limit,
        hasMore: filters.page * filters.limit < result.totalCount,
      };
    },
  };
}
