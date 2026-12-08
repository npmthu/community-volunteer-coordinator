import type { PrismaClient } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { createHealthRepository } from './health.repository.js';

describe('health repository', () => {
  it('checks the database with Prisma', async () => {
    const queryRaw = vi.fn().mockResolvedValue([{ ok: 1 }]);
    const prisma = { $queryRaw: queryRaw as unknown as PrismaClient['$queryRaw'] } as PrismaClient;
    const repository = createHealthRepository(prisma);

    await expect(repository.check()).resolves.toEqual({ status: 'ok' });
    expect(queryRaw).toHaveBeenCalledOnce();
  });
});
