import type { PrismaClient } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';

import { createDashboardService } from './dashboard.service.js';

import type { createDashboardRepository } from './dashboard.repository.js';

type Repository = ReturnType<typeof createDashboardRepository>;

const prisma = {} as PrismaClient;

const coordinatorId = 1;

const input = {
  startDate: '2026-12-01',
  endDate: '2026-12-31',
};

const trendInput = {
  startDate: '2026-12-01',
  endDate: '2026-12-03',
};

function date(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function createMockRepository(overrides: Partial<Repository> = {}): Repository {
  return {
    countEvents: vi.fn().mockResolvedValue(36),

    countActiveVolunteers: vi.fn().mockResolvedValue(120),

    countShifts: vi.fn().mockResolvedValue(85),

    getAttendanceCounts: vi.fn().mockResolvedValue({
      present: 80,
      absent: 10,
      pending: 10,
    }),

    getEventTrendData: vi
      .fn()
      .mockResolvedValue([
        { startDate: date('2026-12-01') },
        { startDate: date('2026-12-01') },
        { startDate: date('2026-12-03') },
      ]),

    getVolunteerTrendData: vi
      .fn()
      .mockResolvedValue([
        { joinedDate: date('2026-12-01') },
        { joinedDate: date('2026-12-02') },
        { joinedDate: date('2026-12-02') },
      ]),

    getShiftTrendData: vi
      .fn()
      .mockResolvedValue([
        { shiftDate: date('2026-12-01') },
        { shiftDate: date('2026-12-02') },
        { shiftDate: date('2026-12-03') },
        { shiftDate: date('2026-12-03') },
      ]),

    getAttendanceTrendData: vi.fn().mockResolvedValue([
      {
        shiftDate: date('2026-12-01'),
        status: 'PRESENT',
      },
      {
        shiftDate: date('2026-12-01'),
        status: 'PRESENT',
      },
      {
        shiftDate: date('2026-12-01'),
        status: 'ABSENT',
      },
      {
        shiftDate: date('2026-12-02'),
        status: 'PENDING',
      },
      {
        shiftDate: date('2026-12-03'),
        status: 'ABSENT',
      },
    ]),

    getEventStatusDistribution: vi.fn().mockResolvedValue([
      { status: 'UPCOMING', count: 3 },
      { status: 'COMPLETED', count: 2 },
      { status: 'CANCELLED', count: 1 },
    ]),

    getEventCategoryDistribution: vi.fn().mockResolvedValue([
      { categoryId: 2, categoryName: 'Education', count: 2 },
      { categoryId: 3, categoryName: 'Environment', count: 3 },
      { categoryId: 1, categoryName: 'Community', count: 1 },
    ]),

    ...overrides,
  } as unknown as Repository;
}

// OVERVIEW SUMMARY

describe('dashboard overview service', () => {
  it('returns the correct overview summary', async () => {
    const repository = createMockRepository();

    const service = createDashboardService(prisma, repository);

    const result = await service.getOverview(coordinatorId, input);

    expect(result).toEqual({
      summary: {
        totalEvents: 36,
        totalVolunteers: 120,
        totalShifts: 85,
        attendanceRate: 88.89,
      },
    });
  });

  it('handles an empty database result', async () => {
    const repository = createMockRepository({
      countEvents: vi.fn().mockResolvedValue(0),

      countActiveVolunteers: vi.fn().mockResolvedValue(0),

      countShifts: vi.fn().mockResolvedValue(0),

      getAttendanceCounts: vi.fn().mockResolvedValue({
        present: 0,
        absent: 0,
        pending: 0,
      }),
    });

    const service = createDashboardService(prisma, repository);

    const result = await service.getOverview(coordinatorId, input);

    expect(result.summary).toEqual({
      totalEvents: 0,
      totalVolunteers: 0,
      totalShifts: 0,
      attendanceRate: null,
    });
  });

  it('returns null when all attendance is pending', async () => {
    const repository = createMockRepository({
      getAttendanceCounts: vi.fn().mockResolvedValue({
        present: 0,
        absent: 0,
        pending: 20,
      }),
    });

    const service = createDashboardService(prisma, repository);

    const result = await service.getOverview(coordinatorId, input);

    expect(result.summary.attendanceRate).toBeNull();
  });

  it('returns zero when all finalized attendance is absent', async () => {
    const repository = createMockRepository({
      getAttendanceCounts: vi.fn().mockResolvedValue({
        present: 0,
        absent: 20,
        pending: 5,
      }),
    });

    const service = createDashboardService(prisma, repository);

    const result = await service.getOverview(coordinatorId, input);

    expect(result.summary.attendanceRate).toBe(0);
  });

  it('returns 100 when all finalized attendance is present', async () => {
    const repository = createMockRepository({
      getAttendanceCounts: vi.fn().mockResolvedValue({
        present: 20,
        absent: 0,
        pending: 5,
      }),
    });

    const service = createDashboardService(prisma, repository);

    const result = await service.getOverview(coordinatorId, input);

    expect(result.summary.attendanceRate).toBe(100);
  });

  it('rejects invalid date ranges before querying the database', async () => {
    const repository = createMockRepository();

    const service = createDashboardService(prisma, repository);

    await expect(
      service.getOverview(coordinatorId, {
        startDate: '2026-12-31',
        endDate: '2026-12-01',
      }),
    ).rejects.toMatchObject({
      extensions: {
        code: 'BAD_USER_INPUT',
      },
    });

    expect(repository.countEvents).not.toHaveBeenCalled();

    expect(repository.countActiveVolunteers).not.toHaveBeenCalled();

    expect(repository.countShifts).not.toHaveBeenCalled();

    expect(repository.getAttendanceCounts).not.toHaveBeenCalled();
  });

  it('passes coordinator and normalized dates to the repository', async () => {
    const repository = createMockRepository();

    const service = createDashboardService(prisma, repository);

    await service.getOverview(coordinatorId, input);

    const expectedRange = expect.objectContaining({
      startDate: date('2026-12-01'),
      endExclusive: date('2027-01-01'),
      granularity: 'DAY',
    });

    expect(repository.countEvents).toHaveBeenCalledWith(coordinatorId, expectedRange);

    expect(repository.countShifts).toHaveBeenCalledWith(coordinatorId, expectedRange);

    expect(repository.getAttendanceCounts).toHaveBeenCalledWith(coordinatorId, expectedRange);

    expect(repository.countActiveVolunteers).toHaveBeenCalledTimes(1);
  });

  it('propagates repository errors', async () => {
    const repository = createMockRepository({
      countEvents: vi.fn().mockRejectedValue(new Error('Database unavailable')),
    });

    const service = createDashboardService(prisma, repository);

    await expect(service.getOverview(coordinatorId, input)).rejects.toThrow('Database unavailable');
  });
});

// DYNAMIC AREA CHART

describe('dashboard overview trend service', () => {
  it('TREND-SVC-01 - returns all four trend series', async () => {
    const repository = createMockRepository();

    const service = createDashboardService(prisma, repository);

    const result = await service.getOverviewTrends(coordinatorId, trendInput);

    expect(Object.keys(result).sort()).toEqual([
      'attendanceRate',
      'events',
      'shifts',
      'volunteers',
    ]);

    for (const series of Object.values(result)) {
      expect(series.granularity).toBe('DAY');
      expect(series.points).toHaveLength(3);
    }

    expect(repository.getEventTrendData).toHaveBeenCalledTimes(1);

    expect(repository.getVolunteerTrendData).toHaveBeenCalledTimes(1);

    expect(repository.getShiftTrendData).toHaveBeenCalledTimes(1);

    expect(repository.getAttendanceTrendData).toHaveBeenCalledTimes(1);

    expect(repository.countEvents).not.toHaveBeenCalled();

    expect(repository.countActiveVolunteers).not.toHaveBeenCalled();

    expect(repository.countShifts).not.toHaveBeenCalled();

    expect(repository.getAttendanceCounts).not.toHaveBeenCalled();
  });

  it('TREND-SVC-02 - aggregates event trend correctly', async () => {
    const service = createDashboardService(prisma, createMockRepository());

    const result = await service.getOverviewTrends(coordinatorId, trendInput);

    expect(result.events.points.map((point) => point.value)).toEqual([2, 0, 1]);
  });

  it('TREND-SVC-03 - aggregates volunteer trend correctly', async () => {
    const service = createDashboardService(prisma, createMockRepository());

    const result = await service.getOverviewTrends(coordinatorId, trendInput);

    expect(result.volunteers.points.map((point) => point.value)).toEqual([1, 2, 0]);
  });

  it('TREND-SVC-04 - aggregates shift trend correctly', async () => {
    const service = createDashboardService(prisma, createMockRepository());

    const result = await service.getOverviewTrends(coordinatorId, trendInput);

    expect(result.shifts.points.map((point) => point.value)).toEqual([1, 1, 2]);
  });

  it('TREND-SVC-05 - calculates attendance rate trend correctly', async () => {
    const service = createDashboardService(prisma, createMockRepository());

    const result = await service.getOverviewTrends(coordinatorId, trendInput);

    expect(result.attendanceRate.points.map((point) => point.value)).toEqual([66.67, null, 0]);
  });

  it('TREND-SVC-06 - handles empty trend datasets', async () => {
    const repository = createMockRepository({
      getEventTrendData: vi.fn().mockResolvedValue([]),

      getVolunteerTrendData: vi.fn().mockResolvedValue([]),

      getShiftTrendData: vi.fn().mockResolvedValue([]),

      getAttendanceTrendData: vi.fn().mockResolvedValue([]),
    });

    const service = createDashboardService(prisma, repository);

    const result = await service.getOverviewTrends(coordinatorId, trendInput);

    expect(result.events.points.map((point) => point.value)).toEqual([0, 0, 0]);

    expect(result.volunteers.points.map((point) => point.value)).toEqual([0, 0, 0]);

    expect(result.shifts.points.map((point) => point.value)).toEqual([0, 0, 0]);

    expect(result.attendanceRate.points.map((point) => point.value)).toEqual([null, null, null]);
  });

  it('TREND-SVC-07 - rejects invalid date ranges', async () => {
    const repository = createMockRepository();

    const service = createDashboardService(prisma, repository);

    await expect(
      service.getOverviewTrends(coordinatorId, {
        startDate: '2026-12-31',
        endDate: '2026-12-01',
      }),
    ).rejects.toMatchObject({
      extensions: {
        code: 'BAD_USER_INPUT',
      },
    });

    expect(repository.getEventTrendData).not.toHaveBeenCalled();

    expect(repository.getVolunteerTrendData).not.toHaveBeenCalled();

    expect(repository.getShiftTrendData).not.toHaveBeenCalled();

    expect(repository.getAttendanceTrendData).not.toHaveBeenCalled();
  });

  it('TREND-SVC-08 - passes coordinator scope to repository', async () => {
    const repository = createMockRepository();

    const service = createDashboardService(prisma, repository);

    await service.getOverviewTrends(2, trendInput);

    expect(repository.getEventTrendData).toHaveBeenCalledWith(2, expect.any(Object));

    expect(repository.getShiftTrendData).toHaveBeenCalledWith(2, expect.any(Object));

    expect(repository.getAttendanceTrendData).toHaveBeenCalledWith(2, expect.any(Object));

    expect(repository.getVolunteerTrendData).toHaveBeenCalledWith(expect.any(Object));
  });

  it('TREND-SVC-09 - passes normalized date range', async () => {
    const repository = createMockRepository();

    const service = createDashboardService(prisma, repository);

    await service.getOverviewTrends(coordinatorId, trendInput);

    const expectedRange = expect.objectContaining({
      startDate: date('2026-12-01'),
      endDate: date('2026-12-03'),
      endExclusive: date('2026-12-04'),
      granularity: 'DAY',
    });

    expect(repository.getEventTrendData).toHaveBeenCalledWith(coordinatorId, expectedRange);

    expect(repository.getVolunteerTrendData).toHaveBeenCalledWith(expectedRange);

    expect(repository.getShiftTrendData).toHaveBeenCalledWith(coordinatorId, expectedRange);

    expect(repository.getAttendanceTrendData).toHaveBeenCalledWith(coordinatorId, expectedRange);
  });

  it('TREND-SVC-10 - propagates repository failures', async () => {
    const repository = createMockRepository({
      getEventTrendData: vi.fn().mockRejectedValue(new Error('Database unavailable')),
    });

    const service = createDashboardService(prisma, repository);

    await expect(service.getOverviewTrends(coordinatorId, trendInput)).rejects.toThrow(
      'Database unavailable',
    );
  });
});

// EVENT ANALYTICS

describe('dashboard event analytics service', () => {
  it('EA-SVC-01 - returns both analytics distributions', async () => {
    const repository = createMockRepository();
    const service = createDashboardService(prisma, repository);
    const result = await service.getEventAnalytics(coordinatorId, input);
    expect(Object.keys(result).sort()).toEqual(['categoryDistribution', 'statusDistribution']);
    expect(result.statusDistribution.reduce((sum, item) => sum + item.count, 0)).toBe(6);
    expect(result.categoryDistribution.reduce((sum, item) => sum + item.count, 0)).toBe(6);
    expect(repository.getEventStatusDistribution).toHaveBeenCalledTimes(1);
    expect(repository.getEventCategoryDistribution).toHaveBeenCalledTimes(1);
    expect(repository.countEvents).not.toHaveBeenCalled();
    expect(repository.getEventTrendData).not.toHaveBeenCalled();
  });

  it('EA-SVC-02 - returns all five statuses in fixed order', async () => {
    const service = createDashboardService(prisma, createMockRepository());
    const result = await service.getEventAnalytics(coordinatorId, input);
    expect(result.statusDistribution.map((item) => item.status)).toEqual([
      'DRAFT',
      'UPCOMING',
      'IN_PROGRESS',
      'COMPLETED',
      'CANCELLED',
    ]);
  });

  it('EA-SVC-03 - fills missing statuses with zero and preserves counts', async () => {
    const service = createDashboardService(prisma, createMockRepository());
    const result = await service.getEventAnalytics(coordinatorId, input);
    expect(result.statusDistribution).toEqual([
      { status: 'DRAFT', count: 0 },
      { status: 'UPCOMING', count: 3 },
      { status: 'IN_PROGRESS', count: 0 },
      { status: 'COMPLETED', count: 2 },
      { status: 'CANCELLED', count: 1 },
    ]);
  });

  it('EA-SVC-04 - sorts categories by descending count without mutating input', async () => {
    const records = [
      { categoryId: 2, categoryName: 'Education', count: 2 },
      { categoryId: 3, categoryName: 'Environment', count: 3 },
      { categoryId: 1, categoryName: 'Community', count: 1 },
    ];
    const repository = createMockRepository({
      getEventCategoryDistribution: vi.fn().mockResolvedValue(records),
    });
    const result = await createDashboardService(prisma, repository).getEventAnalytics(
      coordinatorId,
      input,
    );
    expect(result.categoryDistribution).toEqual([records[1], records[0], records[2]]);
    expect(records.map((item) => item.categoryId)).toEqual([2, 3, 1]);
  });

  it('EA-SVC-05 - breaks category ties by name then ID', async () => {
    const repository = createMockRepository({
      getEventCategoryDistribution: vi.fn().mockResolvedValue([
        { categoryId: 4, categoryName: 'Education', count: 2 },
        { categoryId: 3, categoryName: 'Community', count: 2 },
        { categoryId: 1, categoryName: 'Community', count: 2 },
      ]),
    });
    const result = await createDashboardService(prisma, repository).getEventAnalytics(
      coordinatorId,
      input,
    );
    expect(result.categoryDistribution.map((item) => item.categoryId)).toEqual([1, 3, 4]);
  });

  it('EA-SVC-06 - handles empty analytics data', async () => {
    const repository = createMockRepository({
      getEventStatusDistribution: vi.fn().mockResolvedValue([]),
      getEventCategoryDistribution: vi.fn().mockResolvedValue([]),
    });
    const result = await createDashboardService(prisma, repository).getEventAnalytics(
      coordinatorId,
      input,
    );
    expect(result.statusDistribution).toEqual([
      { status: 'DRAFT', count: 0 },
      { status: 'UPCOMING', count: 0 },
      { status: 'IN_PROGRESS', count: 0 },
      { status: 'COMPLETED', count: 0 },
      { status: 'CANCELLED', count: 0 },
    ]);
    expect(result.categoryDistribution).toEqual([]);
  });

  it('EA-SVC-07 - rejects invalid date ranges before querying', async () => {
    const repository = createMockRepository();
    const service = createDashboardService(prisma, repository);
    for (const invalidInput of [
      { startDate: '2026-12-31', endDate: '2026-12-01' },
      { startDate: '2026-02-30', endDate: '2026-03-01' },
    ]) {
      await expect(service.getEventAnalytics(coordinatorId, invalidInput)).rejects.toMatchObject({
        extensions: { code: 'BAD_USER_INPUT' },
      });
    }
    expect(repository.getEventStatusDistribution).not.toHaveBeenCalled();
    expect(repository.getEventCategoryDistribution).not.toHaveBeenCalled();
  });

  it('EA-SVC-08 - passes authenticated coordinator scope to both methods', async () => {
    const repository = createMockRepository();
    await createDashboardService(prisma, repository).getEventAnalytics(2, input);
    expect(repository.getEventStatusDistribution).toHaveBeenCalledWith(2, expect.any(Object));
    expect(repository.getEventCategoryDistribution).toHaveBeenCalledWith(2, expect.any(Object));
  });

  it('EA-SVC-09 - passes normalized inclusive date range', async () => {
    const repository = createMockRepository();
    await createDashboardService(prisma, repository).getEventAnalytics(coordinatorId, input);
    const expectedRange = {
      startDate: date('2026-12-01'),
      endDate: date('2026-12-31'),
      endExclusive: date('2027-01-01'),
      granularity: 'DAY',
    };
    expect(repository.getEventStatusDistribution).toHaveBeenCalledWith(
      coordinatorId,
      expect.objectContaining(expectedRange),
    );
    expect(repository.getEventCategoryDistribution).toHaveBeenCalledWith(
      coordinatorId,
      expect.objectContaining(expectedRange),
    );
  });

  it('EA-SVC-10 - propagates failures from either repository method', async () => {
    for (const method of ['getEventStatusDistribution', 'getEventCategoryDistribution'] as const) {
      const repository = createMockRepository({
        [method]: vi.fn().mockRejectedValue(new Error('Database unavailable')),
      });
      await expect(
        createDashboardService(prisma, repository).getEventAnalytics(coordinatorId, input),
      ).rejects.toThrow('Database unavailable');
    }
  });
});
