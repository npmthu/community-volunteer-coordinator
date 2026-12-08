import type { PrismaClient } from '@prisma/client';
import { createEventsRepository } from './events.repository.js';

export function createEventsService(prisma: PrismaClient) {
  const repository = createEventsRepository(prisma);
  return {
    list() {
      return repository.list();
    },
  };
}
