import type { PrismaClient } from '@prisma/client';

export function createEventsRepository(prisma: PrismaClient) {
  return {
    list() {
      return prisma.event.findMany({
        select: { id: true, title: true },
        orderBy: { createdAt: 'desc' },
      });
    },
  };
}
