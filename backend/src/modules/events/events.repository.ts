import type { EventStatus, PrismaClient } from '@prisma/client';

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
