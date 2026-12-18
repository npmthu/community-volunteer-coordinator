import type { PrismaClient } from '@prisma/client';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createDashboardRepository } from './dashboard.repository.js';

// TEST FIXTURES

const coordinatorId = 1;

const today = new Date('2026-12-13T00:00:00.000Z');

const limit = 5;

const mockEvent = {
  id: 101,
  title: 'Community Clean-up',
  category: {
    categoryName: 'Environment',
  },
  location: 'Community Park',
  address: 'Ho Chi Minh City',
  startDate: new Date('2026-12-20T00:00:00.000Z'),
  endDate: new Date('2026-12-21T00:00:00.000Z'),
  status: 'UPCOMING' as const,

  shifts: [
    {
      quota: 5,
      _count: {
        schedules: 4,
      },
    },
    {
      quota: 10,
      _count: {
        schedules: 8,
      },
    },
  ],
};

// MOCK PRISMA

const findMany = vi.fn();

const prisma = {
  event: {
    findMany,
  },
} as unknown as PrismaClient;

const repository = createDashboardRepository(prisma);

// UPCOMING EVENTS REPOSITORY TESTS

describe('dashboard upcoming events repository', () => {
  beforeEach(() => {
    findMany.mockReset();
    findMany.mockResolvedValue([mockEvent]);
  });

  it('UE-REP-01 - retrieves upcoming events', async () => {
    const result = await repository.getUpcomingEvents(coordinatorId, today, limit);

    expect(findMany).toHaveBeenCalledTimes(1);

    expect(result).toHaveLength(1);

    expect(result[0]).toEqual({
      eventId: 101,
      title: 'Community Clean-up',
      categoryName: 'Environment',
      location: 'Community Park',
      address: 'Ho Chi Minh City',
      startDate: mockEvent.startDate,
      endDate: mockEvent.endDate,
      status: 'UPCOMING',
      totalShifts: 2,
      totalQuota: 15,
      assignedCount: 12,
    });
  });

  it('UE-REP-02 - applies coordinator data scope', async () => {
    await repository.getUpcomingEvents(2, today, limit);

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          coordinatorId: 2,
        }),
      }),
    );
  });

  it('UE-REP-03 - filters upcoming event status', async () => {
    await repository.getUpcomingEvents(coordinatorId, today, limit);

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: 'UPCOMING',
        }),
      }),
    );
  });

  it('UE-REP-04 - includes events starting today', async () => {
    await repository.getUpcomingEvents(coordinatorId, today, limit);

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          coordinatorId,
          status: 'UPCOMING',
          startDate: {
            gte: today,
          },
        },
      }),
    );
  });

  it('UE-REP-05 - orders events by start date and ID', async () => {
    await repository.getUpcomingEvents(coordinatorId, today, limit);

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [
          {
            startDate: 'asc',
          },
          {
            id: 'asc',
          },
        ],
      }),
    );
  });

  it('UE-REP-06 - applies the requested event limit', async () => {
    await repository.getUpcomingEvents(coordinatorId, today, 3);

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        take: 3,
      }),
    );
  });

  it('UE-REP-07 - selects and maps category and location', async () => {
    const result = await repository.getUpcomingEvents(coordinatorId, today, limit);

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({
          location: true,
          address: true,
          category: {
            select: {
              categoryName: true,
            },
          },
        }),
      }),
    );

    expect(result[0]).toMatchObject({
      categoryName: 'Environment',
      location: 'Community Park',
      address: 'Ho Chi Minh City',
    });
  });

  it('UE-REP-08 - counts only assigned volunteer schedules', async () => {
    await repository.getUpcomingEvents(coordinatorId, today, limit);

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({
          shifts: {
            select: {
              quota: true,
              _count: {
                select: {
                  schedules: {
                    where: {
                      status: 'CONFIRMED',
                      volunteer: {
                        role: 'VOLUNTEER',
                      },
                    },
                  },
                },
              },
            },
          },
        }),
      }),
    );
  });

  it('UE-REP-09 - aggregates shifts quota and assigned count', async () => {
    findMany.mockResolvedValue([
      {
        ...mockEvent,
        shifts: [
          {
            quota: 5,
            _count: {
              schedules: 4,
            },
          },
          {
            quota: 10,
            _count: {
              schedules: 8,
            },
          },
          {
            quota: 3,
            _count: {
              schedules: 0,
            },
          },
        ],
      },
    ]);

    const result = await repository.getUpcomingEvents(coordinatorId, today, limit);

    expect(result[0]).toMatchObject({
      totalShifts: 3,
      totalQuota: 18,
      assignedCount: 12,
    });
  });

  it('UE-REP-10 - handles events without shifts', async () => {
    findMany.mockResolvedValue([
      {
        ...mockEvent,
        shifts: [],
      },
    ]);

    const result = await repository.getUpcomingEvents(coordinatorId, today, limit);

    expect(result[0]).toMatchObject({
      totalShifts: 0,
      totalQuota: 0,
      assignedCount: 0,
    });
  });

  it('UE-REP-11 - returns an empty upcoming event list', async () => {
    findMany.mockResolvedValue([]);

    const result = await repository.getUpcomingEvents(coordinatorId, today, limit);

    expect(result).toEqual([]);
  });

  it('UE-REP-12 - propagates database errors', async () => {
    const error = new Error('Database connection failed');

    findMany.mockRejectedValue(error);

    await expect(repository.getUpcomingEvents(coordinatorId, today, limit)).rejects.toBe(error);
  });
});
