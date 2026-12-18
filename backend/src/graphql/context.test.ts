import type { PrismaClient } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { createViewerSignedUpLoader } from './context.js';

describe('viewerSignedUpLoader', () => {
  it('returns false for all shifts when unauthenticated without querying Prisma', async () => {
    const findMany = vi.fn();
    const prisma = { schedule: { findMany } } as unknown as Pick<PrismaClient, 'schedule'>;
    const loader = createViewerSignedUpLoader(prisma, null);

    await expect(loader.loadMany([1, 2])).resolves.toEqual([false, false]);
    expect(findMany).not.toHaveBeenCalled();
  });

  it('batches active signup lookups for the authenticated viewer', async () => {
    const findMany = vi.fn().mockResolvedValue([{ shiftId: 2 }]);
    const prisma = { schedule: { findMany } } as unknown as Pick<PrismaClient, 'schedule'>;
    const loader = createViewerSignedUpLoader(prisma, {
      userId: 9,
      role: 'VOLUNTEER',
      email: 'v@example.com',
    });

    await expect(loader.loadMany([1, 2, 3])).resolves.toEqual([false, true, false]);
    expect(findMany).toHaveBeenCalledWith({
      where: {
        volunteerId: 9,
        shiftId: { in: [1, 2, 3] },
        status: 'CONFIRMED',
      },
      select: { shiftId: true },
    });
  });
});
