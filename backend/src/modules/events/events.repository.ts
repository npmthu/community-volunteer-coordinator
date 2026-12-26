import type { EventStatus, Prisma, PrismaClient } from '@prisma/client';
import type { EventSearch } from './events.validation.js';

export interface EventFilterInput {
  status?: EventStatus | null;
  categoryId?: number | null;
  location?: string | null;
  coordinatorId?: number;
}

export interface CreateEventRecordInput {
  coordinatorId: number;
  categoryId: number;
  title: string;
  description?: string | null;
  location: string;
  address: string;
  startDate: Date;
  endDate: Date;
  status: EventStatus;
}

export interface UpdateEventRecordInput {
  coordinatorId?: number;
  categoryId?: number;
  title?: string;
  description?: string | null;
  location?: string;
  address?: string;
  startDate?: Date;
  endDate?: Date;
  status?: EventStatus;
}

const orderByField = {
  TITLE: 'title',
  START_DATE: 'startDate',
  CREATED_AT: 'createdAt',
} as const;

const eventInclude = {
  coordinator: {
    select: {
      id: true,
      fullName: true,
      email: true,
    },
  },
  shifts: {
    select: {
      startTime: true,
      endTime: true,
    },
  },
  category: {
    select: {
      id: true,
      categoryName: true,
    },
  },
} as const;

export function createEventsRepository(prisma: PrismaClient) {
  return {
    list(filter?: EventFilterInput) {
      return prisma.event.findMany({
        where: {
          ...(filter?.coordinatorId !== undefined ? { coordinatorId: filter.coordinatorId } : {}),
          ...(filter?.status ? { status: filter.status } : {}),
          ...(filter?.categoryId ? { categoryId: filter.categoryId } : {}),
          ...(filter?.location
            ? { location: { contains: filter.location.trim(), mode: 'insensitive' } }
            : {}),
        },
        include: eventInclude,
        orderBy: { createdAt: 'desc' },
      });
    },

    async search(input: EventSearch, scope?: { coordinatorId?: number }) {
      const andClauses: Prisma.EventWhereInput[] = [];
      if (scope?.coordinatorId !== undefined) {
        andClauses.push({ coordinatorId: scope.coordinatorId });
      } else {
        andClauses.push({ status: { not: 'DRAFT' } });
      }
      if (input.search) {
        andClauses.push({
          OR: [
            { title: { contains: input.search, mode: 'insensitive' } },
            { description: { contains: input.search, mode: 'insensitive' } },
            { location: { contains: input.search, mode: 'insensitive' } },
            { address: { contains: input.search, mode: 'insensitive' } },
            {
              category: {
                is: { categoryName: { contains: input.search, mode: 'insensitive' } },
              },
            },
          ],
        });
      }

      const startDateToExclusive = input.startDateTo
        ? new Date(`${input.startDateTo}T00:00:00.000Z`)
        : undefined;
      startDateToExclusive?.setUTCDate(startDateToExclusive.getUTCDate() + 1);
      const endDateToExclusive = input.endDateTo
        ? new Date(`${input.endDateTo}T00:00:00.000Z`)
        : undefined;
      endDateToExclusive?.setUTCDate(endDateToExclusive.getUTCDate() + 1);

      const where: Prisma.EventWhereInput = {
        AND: andClauses,
        ...(input.status ? { status: input.status } : {}),
        ...(input.categoryId ? { categoryId: input.categoryId } : {}),
        ...(input.location ? { location: { contains: input.location, mode: 'insensitive' } } : {}),
        ...(input.startDateFrom || startDateToExclusive
          ? {
              startDate: {
                ...(input.startDateFrom
                  ? { gte: new Date(`${input.startDateFrom}T00:00:00.000Z`) }
                  : {}),
                ...(startDateToExclusive ? { lt: startDateToExclusive } : {}),
              },
            }
          : {}),
        ...(input.endDateFrom || endDateToExclusive
          ? {
              endDate: {
                ...(input.endDateFrom
                  ? { gte: new Date(`${input.endDateFrom}T00:00:00.000Z`) }
                  : {}),
                ...(endDateToExclusive ? { lt: endDateToExclusive } : {}),
              },
            }
          : {}),
      };

      const direction = input.sortDirection.toLowerCase() as Prisma.SortOrder;
      const skip = (input.page - 1) * input.limit;

      const [items, totalCount] = await Promise.all([
        prisma.event.findMany({
          where,
          include: eventInclude,
          orderBy: [{ [orderByField[input.sortField]]: direction }, { id: 'asc' }],
          skip,
          take: input.limit,
        }),
        prisma.event.count({ where }),
      ]);

      return { items, totalCount };
    },

    findById(id: number) {
      return prisma.event.findUnique({
        where: { id },
        include: eventInclude,
      });
    },

    listCategories() {
      return prisma.eventCategory.findMany({
        orderBy: { categoryName: 'asc' },
      });
    },

    findCategoryById(categoryId: number) {
      return prisma.eventCategory.findUnique({
        where: { id: categoryId },
      });
    },

    findUserById(userId: number) {
      return prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, role: true },
      });
    },

    create(data: CreateEventRecordInput) {
      return prisma.event.create({
        data,
        include: eventInclude,
      });
    },

    update(id: number, data: UpdateEventRecordInput) {
      return prisma.event.update({
        where: { id },
        data,
        include: eventInclude,
      });
    },

    delete(id: number) {
      return prisma.event.delete({
        where: { id },
      });
    },
  };
}
