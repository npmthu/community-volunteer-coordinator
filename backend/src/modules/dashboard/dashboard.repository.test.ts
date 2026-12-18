import type { PrismaClient } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';

import { createDashboardRepository } from './dashboard.repository.js';

import { normalizeDashboardDateRange } from './dashboard.time.js';

const coordinatorId = 1;

const range = normalizeDashboardDateRange({
  startDate: '2026-12-01',
  endDate: '2026-12-31',
});

function date(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function createMockPrisma() {
  return {
    event: {
      groupBy: vi.fn().mockResolvedValue([
        { status: 'UPCOMING', _count: { _all: 2 } },
        { status: 'CANCELLED', _count: { _all: 1 } },
      ]),
      count: vi.fn().mockResolvedValue(3),
      findMany: vi
        .fn()
        .mockResolvedValue([{ startDate: date('2026-12-01') }, { startDate: date('2026-12-03') }]),
    },

    eventCategory: {
      findMany: vi.fn().mockResolvedValue([
        { id: 1, categoryName: 'Community' },
        { id: 2, categoryName: 'Environment' },
      ]),
    },

    user: {
      count: vi.fn().mockResolvedValue(10),
      findMany: vi
        .fn()
        .mockResolvedValue([
          { joinedDate: date('2026-12-02') },
          { joinedDate: date('2026-12-05') },
        ]),
    },

    shift: {
      count: vi.fn().mockResolvedValue(4),
      findMany: vi
        .fn()
        .mockResolvedValue([{ shiftDate: date('2026-12-01') }, { shiftDate: date('2026-12-03') }]),
    },

    attendance: {
      groupBy: vi.fn().mockResolvedValue([
        {
          status: 'PRESENT',
          _count: { _all: 4 },
        },
        {
          status: 'ABSENT',
          _count: { _all: 2 },
        },
        {
          status: 'PENDING',
          _count: { _all: 3 },
        },
      ]),

      findMany: vi.fn().mockResolvedValue([
        {
          status: 'PRESENT',
          schedule: {
            shift: {
              shiftDate: date('2026-12-01'),
            },
          },
        },
        {
          status: 'ABSENT',
          schedule: {
            shift: {
              shiftDate: date('2026-12-01'),
            },
          },
        },
        {
          status: 'PENDING',
          schedule: {
            shift: {
              shiftDate: date('2026-12-03'),
            },
          },
        },
      ]),
    },
  };
}

function setup() {
  const prisma = createMockPrisma();

  const repository = createDashboardRepository(prisma as unknown as PrismaClient);

  return { prisma, repository };
}

// OVERVIEW SUMMARY

describe('dashboard repository', () => {
  it('REP-01 - counts events by coordinator', async () => {
    const { prisma, repository } = setup();

    const result = await repository.countEvents(coordinatorId, range);

    expect(prisma.event.count).toHaveBeenCalledTimes(1);

    expect(prisma.event.count).toHaveBeenCalledWith({
      where: expect.objectContaining({
        coordinatorId,
      }),
    });

    expect(result).toBe(3);
  });

  it('REP-02 - filters events by date range', async () => {
    const { prisma, repository } = setup();

    await repository.countEvents(coordinatorId, range);

    expect(prisma.event.count).toHaveBeenCalledWith({
      where: {
        coordinatorId,
        startDate: {
          gte: date('2026-12-01'),
          lt: date('2027-01-01'),
        },
      },
    });
  });

  it('REP-03 - counts only active volunteers', async () => {
    const { prisma, repository } = setup();

    const result = await repository.countActiveVolunteers();

    expect(prisma.user.count).toHaveBeenCalledWith({
      where: {
        role: 'VOLUNTEER',
        status: 'ACTIVE',
      },
    });

    expect(result).toBe(10);
  });

  it('REP-04 - counts shifts by coordinator and date range', async () => {
    const { prisma, repository } = setup();

    const result = await repository.countShifts(coordinatorId, range);

    expect(prisma.shift.count).toHaveBeenCalledWith({
      where: {
        shiftDate: {
          gte: range.startDate,
          lt: range.endExclusive,
        },
        event: expect.objectContaining({
          coordinatorId,
        }),
      },
    });

    expect(result).toBe(4);
  });

  it('REP-05 - excludes shifts from cancelled events', async () => {
    const { prisma, repository } = setup();

    await repository.countShifts(coordinatorId, range);

    expect(prisma.shift.count).toHaveBeenCalledWith({
      where: {
        shiftDate: {
          gte: range.startDate,
          lt: range.endExclusive,
        },
        event: {
          coordinatorId,
          status: {
            not: 'CANCELLED',
          },
        },
      },
    });
  });

  it('REP-06 - filters attendance by valid assigned schedules', async () => {
    const { prisma, repository } = setup();

    await repository.getAttendanceCounts(coordinatorId, range);

    expect(prisma.attendance.groupBy).toHaveBeenCalledWith({
      by: ['status'],
      where: {
        schedule: {
          status: 'CONFIRMED',
          volunteer: {
            role: 'VOLUNTEER',
          },
          shift: {
            shiftDate: {
              gte: range.startDate,
              lt: range.endExclusive,
            },
            event: {
              coordinatorId,
              status: {
                not: 'CANCELLED',
              },
            },
          },
        },
      },
      _count: {
        _all: true,
      },
    });
  });

  it('REP-07 - groups attendance counts by status', async () => {
    const { repository } = setup();

    const result = await repository.getAttendanceCounts(coordinatorId, range);

    expect(result).toEqual({
      present: 4,
      absent: 2,
      pending: 3,
    });
  });

  it('REP-08 - returns zero counts when attendance is empty', async () => {
    const { prisma, repository } = setup();

    prisma.attendance.groupBy.mockResolvedValue([]);

    const result = await repository.getAttendanceCounts(coordinatorId, range);

    expect(result).toEqual({
      present: 0,
      absent: 0,
      pending: 0,
    });
  });

  it('REP-09 - returns zero for missing attendance statuses', async () => {
    const { prisma, repository } = setup();

    prisma.attendance.groupBy.mockResolvedValue([
      {
        status: 'PRESENT',
        _count: { _all: 5 },
      },
    ]);

    const result = await repository.getAttendanceCounts(coordinatorId, range);

    expect(result).toEqual({
      present: 5,
      absent: 0,
      pending: 0,
    });
  });

  it('REP-10 - propagates database errors', async () => {
    const { prisma, repository } = setup();

    prisma.event.count.mockRejectedValue(new Error('Database unavailable'));

    await expect(repository.countEvents(coordinatorId, range)).rejects.toThrow(
      'Database unavailable',
    );
  });
});

// DYNAMIC AREA CHART

describe('dashboard trend repository', () => {
  it('TREND-REP-01 - retrieves event trend data', async () => {
    const { prisma, repository } = setup();

    const result = await repository.getEventTrendData(coordinatorId, range);

    expect(prisma.event.findMany).toHaveBeenCalledWith({
      where: {
        coordinatorId,
        startDate: {
          gte: range.startDate,
          lt: range.endExclusive,
        },
      },
      select: {
        startDate: true,
      },
      orderBy: {
        startDate: 'asc',
      },
    });

    expect(result).toEqual([{ startDate: date('2026-12-01') }, { startDate: date('2026-12-03') }]);
  });

  it('TREND-REP-02 - applies coordinator scope to events', async () => {
    const { prisma, repository } = setup();

    await repository.getEventTrendData(2, range);

    expect(prisma.event.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          coordinatorId: 2,
        }),
      }),
    );
  });

  it('TREND-REP-03 - retrieves volunteer joined dates', async () => {
    const { prisma, repository } = setup();

    const result = await repository.getVolunteerTrendData(range);

    expect(prisma.user.findMany).toHaveBeenCalledWith({
      where: {
        role: 'VOLUNTEER',
        joinedDate: {
          gte: range.startDate,
          lt: range.endExclusive,
        },
      },
      select: {
        joinedDate: true,
      },
      orderBy: {
        joinedDate: 'asc',
      },
    });

    expect(result).toEqual([
      { joinedDate: date('2026-12-02') },
      { joinedDate: date('2026-12-05') },
    ]);
  });

  it('TREND-REP-04 - filters volunteer role', async () => {
    const { prisma, repository } = setup();

    await repository.getVolunteerTrendData(range);

    expect(prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          role: 'VOLUNTEER',
        }),
      }),
    );
  });

  it('TREND-REP-05 - retrieves shift trend data', async () => {
    const { prisma, repository } = setup();

    const result = await repository.getShiftTrendData(coordinatorId, range);

    expect(prisma.shift.findMany).toHaveBeenCalledWith({
      where: {
        shiftDate: {
          gte: range.startDate,
          lt: range.endExclusive,
        },
        event: {
          coordinatorId,
          status: {
            not: 'CANCELLED',
          },
        },
      },
      select: {
        shiftDate: true,
      },
      orderBy: {
        shiftDate: 'asc',
      },
    });

    expect(result).toEqual([{ shiftDate: date('2026-12-01') }, { shiftDate: date('2026-12-03') }]);
  });

  it('TREND-REP-06 - excludes cancelled events from shift trend', async () => {
    const { prisma, repository } = setup();

    await repository.getShiftTrendData(2, range);

    expect(prisma.shift.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          event: {
            coordinatorId: 2,
            status: {
              not: 'CANCELLED',
            },
          },
        }),
      }),
    );
  });

  it('TREND-REP-07 - retrieves attendance trend data', async () => {
    const { prisma, repository } = setup();

    await repository.getAttendanceTrendData(coordinatorId, range);

    expect(prisma.attendance.findMany).toHaveBeenCalledWith({
      where: {
        schedule: {
          status: 'CONFIRMED',
          volunteer: {
            role: 'VOLUNTEER',
          },
          shift: {
            shiftDate: {
              gte: range.startDate,
              lt: range.endExclusive,
            },
            event: {
              coordinatorId,
              status: {
                not: 'CANCELLED',
              },
            },
          },
        },
      },
      select: {
        status: true,
        schedule: {
          select: {
            shift: {
              select: {
                shiftDate: true,
              },
            },
          },
        },
      },
    });
  });

  it('TREND-REP-08 - filters assigned volunteer schedules', async () => {
    const { prisma, repository } = setup();

    await repository.getAttendanceTrendData(2, range);

    expect(prisma.attendance.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          schedule: expect.objectContaining({
            status: 'CONFIRMED',
            volunteer: {
              role: 'VOLUNTEER',
            },
            shift: expect.objectContaining({
              event: {
                coordinatorId: 2,
                status: {
                  not: 'CANCELLED',
                },
              },
            }),
          }),
        },
      }),
    );
  });

  it('TREND-REP-09 - maps attendance records correctly', async () => {
    const { repository } = setup();

    const result = await repository.getAttendanceTrendData(coordinatorId, range);

    expect(result).toEqual([
      {
        shiftDate: date('2026-12-01'),
        status: 'PRESENT',
      },
      {
        shiftDate: date('2026-12-01'),
        status: 'ABSENT',
      },
      {
        shiftDate: date('2026-12-03'),
        status: 'PENDING',
      },
    ]);
  });

  it('TREND-REP-10 - handles empty trend datasets', async () => {
    const { prisma, repository } = setup();

    prisma.event.findMany.mockResolvedValue([]);
    prisma.user.findMany.mockResolvedValue([]);
    prisma.shift.findMany.mockResolvedValue([]);
    prisma.attendance.findMany.mockResolvedValue([]);

    const results = await Promise.all([
      repository.getEventTrendData(coordinatorId, range),
      repository.getVolunteerTrendData(range),
      repository.getShiftTrendData(coordinatorId, range),
      repository.getAttendanceTrendData(coordinatorId, range),
    ]);

    expect(results).toEqual([[], [], [], []]);
  });

  it('TREND-REP-11 - propagates trend database errors', async () => {
    const { prisma, repository } = setup();

    prisma.attendance.findMany.mockRejectedValue(new Error('Database unavailable'));

    await expect(repository.getAttendanceTrendData(coordinatorId, range)).rejects.toThrow(
      'Database unavailable',
    );
  });
});

// EVENT ANALYTICS

describe('dashboard event analytics repository', () => {
  const expectedWhere = {
    coordinatorId,
    startDate: {
      gte: date('2026-12-01'),
      lt: date('2027-01-01'),
    },
  };

  function setupCategories() {
    const result = setup();
    result.prisma.event.groupBy.mockResolvedValue([
      { categoryId: 2, _count: { _all: 1 } },
      { categoryId: 1, _count: { _all: 2 } },
    ]);
    return result;
  }

  it('EA-REP-01 - groups events by status', async () => {
    const { prisma, repository } = setup();
    await repository.getEventStatusDistribution(coordinatorId, range);
    expect(prisma.event.groupBy).toHaveBeenCalledTimes(1);
    expect(prisma.event.groupBy).toHaveBeenCalledWith({
      by: ['status'],
      where: expectedWhere,
      _count: { _all: true },
    });
  });

  it('EA-REP-02 - applies coordinator scope to status distribution', async () => {
    const { prisma, repository } = setup();
    await repository.getEventStatusDistribution(2, range);
    expect(prisma.event.groupBy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { ...expectedWhere, coordinatorId: 2 },
      }),
    );
  });

  it('EA-REP-03 - applies the inclusive date range', async () => {
    const { prisma, repository } = setup();
    const singleDay = normalizeDashboardDateRange({
      startDate: '2026-12-15',
      endDate: '2026-12-15',
    });
    await repository.getEventStatusDistribution(coordinatorId, singleDay);
    expect(prisma.event.groupBy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          coordinatorId,
          startDate: { gte: date('2026-12-15'), lt: date('2026-12-16') },
        },
      }),
    );
  });

  it('EA-REP-04 - includes cancelled events', async () => {
    const { prisma, repository } = setup();
    const result = await repository.getEventStatusDistribution(coordinatorId, range);
    expect(prisma.event.groupBy).toHaveBeenCalledWith(
      expect.objectContaining({ where: expectedWhere }),
    );
    expect(result).toContainEqual({ status: 'CANCELLED', count: 1 });
  });

  it('EA-REP-05 - maps status counts correctly', async () => {
    const { repository } = setup();
    expect(await repository.getEventStatusDistribution(coordinatorId, range)).toEqual([
      { status: 'UPCOMING', count: 2 },
      { status: 'CANCELLED', count: 1 },
    ]);
  });

  it('EA-REP-06 - returns empty status records', async () => {
    const { prisma, repository } = setup();
    prisma.event.groupBy.mockResolvedValue([]);
    expect(await repository.getEventStatusDistribution(coordinatorId, range)).toEqual([]);
  });

  it('EA-REP-07 - groups events by category ID', async () => {
    const { prisma, repository } = setupCategories();
    await repository.getEventCategoryDistribution(coordinatorId, range);
    expect(prisma.event.groupBy).toHaveBeenCalledTimes(1);
    expect(prisma.event.groupBy).toHaveBeenCalledWith({
      by: ['categoryId'],
      where: expectedWhere,
      _count: { _all: true },
    });
  });

  it('EA-REP-08 - applies coordinator and date scope to categories', async () => {
    const { prisma, repository } = setupCategories();
    await repository.getEventCategoryDistribution(2, range);
    expect(prisma.event.groupBy).toHaveBeenCalledWith({
      by: ['categoryId'],
      where: { ...expectedWhere, coordinatorId: 2 },
      _count: { _all: true },
    });
  });

  it('EA-REP-09 - looks up and maps category names by ID', async () => {
    const { prisma, repository } = setupCategories();
    const result = await repository.getEventCategoryDistribution(coordinatorId, range);
    expect(prisma.eventCategory.findMany).toHaveBeenCalledTimes(1);
    expect(prisma.eventCategory.findMany).toHaveBeenCalledWith({
      where: { id: { in: [2, 1] } },
      select: { id: true, categoryName: true },
    });
    expect(result).toEqual([
      { categoryId: 2, categoryName: 'Environment', count: 1 },
      { categoryId: 1, categoryName: 'Community', count: 2 },
    ]);
  });

  it('EA-REP-10 - skips category lookup when no events exist', async () => {
    const { prisma, repository } = setup();
    prisma.event.groupBy.mockResolvedValue([]);
    expect(await repository.getEventCategoryDistribution(coordinatorId, range)).toEqual([]);
    expect(prisma.eventCategory.findMany).not.toHaveBeenCalled();
  });

  it('EA-REP-11 - rejects a missing category', async () => {
    const { prisma, repository } = setupCategories();
    prisma.eventCategory.findMany.mockResolvedValue([]);
    await expect(repository.getEventCategoryDistribution(coordinatorId, range)).rejects.toThrow(
      'Event category 2 not found.',
    );
  });

  it('EA-REP-12 - propagates database errors', async () => {
    const { prisma, repository } = setup();
    prisma.event.groupBy.mockRejectedValue(new Error('Database unavailable'));
    await expect(repository.getEventStatusDistribution(coordinatorId, range)).rejects.toThrow(
      'Database unavailable',
    );
    await expect(repository.getEventCategoryDistribution(coordinatorId, range)).rejects.toThrow(
      'Database unavailable',
    );
    expect(prisma.eventCategory.findMany).not.toHaveBeenCalled();

    const categorySetup = setupCategories();
    categorySetup.prisma.eventCategory.findMany.mockRejectedValue(
      new Error('Category lookup failed'),
    );
    await expect(
      categorySetup.repository.getEventCategoryDistribution(coordinatorId, range),
    ).rejects.toThrow('Category lookup failed');
  });
});
