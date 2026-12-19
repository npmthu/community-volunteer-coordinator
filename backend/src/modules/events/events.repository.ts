import type { ApplicationMode, EventStatus, Prisma, PrismaClient } from '@prisma/client';
import type { EventSearch } from './events.validation.js';

export interface EventFilterInput {
  status?: EventStatus | null;
  categoryId?: number | null;
  location?: string | null;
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
  applicationMode: ApplicationMode;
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
  applicationMode?: ApplicationMode;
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

    async search(input: EventSearch, viewerCoordinatorId: number) {
      const andClauses: Prisma.EventWhereInput[] = [
        {
          OR: [{ status: { not: 'DRAFT' } }, { coordinatorId: viewerCoordinatorId }],
        },
      ];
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

    findByIdInTransaction(tx: Prisma.TransactionClient, id: number) {
      return tx.event.findUnique({
        where: { id },
        include: eventInclude,
      });
    },

    lockEvent(tx: Prisma.TransactionClient, eventId: number) {
      return tx.$queryRaw`SELECT "event_id" FROM "events" WHERE "event_id" = ${eventId} FOR UPDATE`;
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

    countSchedulesForEvent(eventId: number) {
      return prisma.schedule.count({ where: { shift: { eventId } } });
    },

    countSchedulesForEventInTransaction(tx: Prisma.TransactionClient, eventId: number) {
      return tx.schedule.count({ where: { shift: { eventId } } });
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

    updateInTransaction(tx: Prisma.TransactionClient, id: number, data: UpdateEventRecordInput) {
      return tx.event.update({
        where: { id },
        data,
        include: eventInclude,
      });
    },

    async deleteInTransaction(tx: Prisma.TransactionClient, id: number) {
      await tx.schedulePlanRun.deleteMany({ where: { eventId: id } });
      await tx.schedule.deleteMany({ where: { shift: { eventId: id } } });
      await tx.shift.deleteMany({ where: { eventId: id } });
      return tx.event.delete({ where: { id } });
    },
  };
}
