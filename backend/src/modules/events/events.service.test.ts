import type { PrismaClient } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { createEventsRepository } from './events.repository.js';
import { createEventsService } from './events.service.js';

function makeEventRecord(
  overrides: Partial<{ id: number; coordinatorId: number; status: 'DRAFT' | 'UPCOMING' }> = {},
) {
  return {
    id: overrides.id ?? 1,
    coordinatorId: overrides.coordinatorId ?? 10,
    categoryId: 2,
    title: 'Beach Clean-up',
    description: 'Clean the coast',
    location: 'Thu Duc',
    address: '123 Park St',
    startDate: new Date('2026-12-20T00:00:00.000Z'),
    endDate: new Date('2026-12-20T00:00:00.000Z'),
    status: overrides.status ?? ('UPCOMING' as const),
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-01T00:00:00.000Z'),
    coordinator: { id: overrides.coordinatorId ?? 10, fullName: 'Casey', email: 'c@example.com' },
    category: { id: 2, categoryName: 'Environment' },
  };
}

describe('events search & visibility', () => {
  it('enforces draft ownership visibility in repository search and passes filters/pagination', async () => {
    const findMany = vi.fn().mockResolvedValue([makeEventRecord()]);
    const count = vi.fn().mockResolvedValue(25);
    const prisma = { event: { findMany, count } } as unknown as PrismaClient;

    const repo = createEventsRepository(prisma);
    const result = await repo.search(
      {
        search: 'Clean',
        status: 'UPCOMING',
        categoryId: 2,
        location: 'Thu Duc',
        startDateFrom: '2026-12-01',
        startDateTo: '2026-12-31',
        page: 2,
        limit: 10,
        sortField: 'START_DATE',
        sortDirection: 'DESC',
      },
      10,
    );

    expect(result.totalCount).toBe(25);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          AND: expect.arrayContaining([
            { OR: [{ status: { not: 'DRAFT' } }, { coordinatorId: 10 }] },
          ]),
          status: 'UPCOMING',
          categoryId: 2,
          location: { contains: 'Thu Duc', mode: 'insensitive' },
          startDate: {
            gte: new Date('2026-12-01T00:00:00.000Z'),
            lte: new Date('2026-12-31T00:00:00.000Z'),
          },
        }),
        orderBy: [{ startDate: 'desc' }, { id: 'asc' }],
        skip: 10,
        take: 10,
      }),
    );
  });

  it('validates search input, normalizes blank strings, and computes hasMore', async () => {
    const findMany = vi.fn().mockResolvedValue([makeEventRecord()]);
    const count = vi.fn().mockResolvedValue(3);
    const prisma = { event: { findMany, count } } as unknown as PrismaClient;
    const service = createEventsService(prisma);
    const actor = { userId: 10, role: 'COORDINATOR' };

    const pageOne = await service.search(
      {
        filter: { search: '   ', location: '  ' },
        page: { page: 1, limit: 2 },
      },
      actor,
    );
    expect(pageOne.hasMore).toBe(true);
    expect(pageOne.page).toBe(1);
    expect(pageOne.limit).toBe(2);
    expect(pageOne.items[0]).toMatchObject({
      id: 1,
      category: { id: 2, categoryName: 'Environment' },
      startDate: '2026-12-20T00:00:00.000Z',
    });

    const pageTwo = await service.search({ page: { page: 2, limit: 2 } }, actor);
    expect(pageTwo.hasMore).toBe(false);

    await expect(service.search({ page: { page: 1, limit: 101 } }, actor)).rejects.toMatchObject({
      extensions: { code: 'BAD_USER_INPUT' },
    });

    await expect(
      service.search({ filter: { startDateFrom: '2026-12-31', startDateTo: '2026-12-01' } }, actor),
    ).rejects.toMatchObject({ extensions: { code: 'BAD_USER_INPUT' } });
  });

  it('deletes dependent plan runs, schedules, and shifts before the event', async () => {
    const order: string[] = [];
    const tx = {
      schedulePlanRun: {
        deleteMany: vi.fn(async () => {
          order.push('planRuns');
        }),
      },
      schedule: {
        deleteMany: vi.fn(async () => {
          order.push('schedules');
        }),
      },
      shift: {
        deleteMany: vi.fn(async () => {
          order.push('shifts');
        }),
      },
      event: {
        delete: vi.fn(async () => {
          order.push('event');
        }),
      },
    };
    const prisma = {
      event: { findUnique: vi.fn().mockResolvedValue(makeEventRecord()) },
      $transaction: vi.fn(async (callback: (client: typeof tx) => unknown) => callback(tx)),
    } as unknown as PrismaClient;

    const service = createEventsService(prisma);
    await expect(service.delete(1, { userId: 10, role: 'COORDINATOR' })).resolves.toBe(true);

    expect(order).toEqual(['planRuns', 'schedules', 'shifts', 'event']);
    expect(tx.schedulePlanRun.deleteMany).toHaveBeenCalledWith({ where: { eventId: 1 } });
    expect(tx.schedule.deleteMany).toHaveBeenCalledWith({ where: { shift: { eventId: 1 } } });
    expect(tx.shift.deleteMany).toHaveBeenCalledWith({ where: { eventId: 1 } });
  });

  it('hides other coordinators DRAFT events in list and getById', async () => {
    const ownDraft = makeEventRecord({ id: 1, coordinatorId: 10, status: 'DRAFT' });
    const otherDraft = makeEventRecord({ id: 2, coordinatorId: 99, status: 'DRAFT' });
    const upcoming = makeEventRecord({ id: 3, coordinatorId: 99, status: 'UPCOMING' });
    const prisma = {
      event: {
        findMany: vi.fn().mockResolvedValue([ownDraft, otherDraft, upcoming]),
        findUnique: vi.fn().mockResolvedValue(otherDraft),
      },
    } as unknown as PrismaClient;

    const service = createEventsService(prisma);
    const listResult = await service.list(undefined, { userId: 10, role: 'COORDINATOR' });
    expect(listResult.map((e) => e.id)).toEqual([1, 3]);

    const draftResult = await service.getById(2, { userId: 10, role: 'COORDINATOR' });
    expect(draftResult).toBeNull();
  });
});
