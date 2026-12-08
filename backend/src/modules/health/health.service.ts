import type { PrismaClient } from '@prisma/client';
import { createHealthRepository } from './health.repository.js';

export function createHealthService(prisma: PrismaClient) {
  const repository = createHealthRepository(prisma);
  return {
    check() {
      return repository.check();
    },
  };
}
