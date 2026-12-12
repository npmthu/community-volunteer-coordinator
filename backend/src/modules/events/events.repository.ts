import type { Prisma, PrismaClient } from '@prisma/client';
import type { EventSearch } from './events.validation.js';

const orderByField = {
  TITLE: 'title',
  START_DATE: 'startDate',
  CREATED_AT: 'createdAt',
} as const;

export function createEventsRepository(prisma: PrismaClient) {
  return {
    async list(input: EventSearch) {
      const where: Prisma.EventWhereInput = {
        ...(input.status ? { status: input.status } : {}),
        ...(input.categoryId ? { categoryId: input.categoryId } : {}),
        ...(input.location ? { location: { contains: input.location, mode: 'insensitive' } } : {}),
        ...(input.search
          ? {
              OR: [
                { title: { contains: input.search, mode: 'insensitive' } },
                { description: { contains: input.search, mode: 'insensitive' } },
                { location: { contains: input.search, mode: 'insensitive' } },
                { address: { contains: input.search, mode: 'insensitive' } },
              ],
            }
          : {}),
        ...(input.startDateFrom || input.startDateTo
          ? {
              startDate: {
                ...(input.startDateFrom
                  ? { gte: new Date(`${input.startDateFrom}T00:00:00.000Z`) }
                  : {}),
                ...(input.startDateTo
                  ? { lte: new Date(`${input.startDateTo}T00:00:00.000Z`) }
                  : {}),
              },
            }
          : {}),
      };
      const direction = input.sortDirection.toLowerCase() as Prisma.SortOrder;
      const skip = (input.page - 1) * input.limit;

      const [items, totalCount] = await Promise.all([
        prisma.event.findMany({
          where,
          select: {
            id: true,
            title: true,
            description: true,
            location: true,
            address: true,
            startDate: true,
            endDate: true,
            status: true,
            category: { select: { id: true, categoryName: true } },
          },
          orderBy: [{ [orderByField[input.sortField]]: direction }, { id: 'asc' }],
          skip,
          take: input.limit,
        }),
        prisma.event.count({ where }),
      ]);

      return { items, totalCount };
    },
  };
}
