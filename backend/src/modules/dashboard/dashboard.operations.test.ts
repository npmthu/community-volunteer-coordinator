import { buildAttentionRequired } from './dashboard.operations.js';

import {
  getHeatmapDay,
  getHeatmapTimeSlot,
  buildWeeklyActivityHeatmap,
} from './dashboard.operations.js';

import { buildOperationsTrends } from './dashboard.operations.js';
import { normalizeDashboardDateRange } from './dashboard.time.js';

import { describe, expect, it } from 'vitest';

import {
  getShiftStartInstant,
  isUpcomingShift,
  isUnderstaffedShift,
  buildOperationsSummary,
} from './dashboard.operations.js';

import type { DashboardOperationsShiftRecord } from './dashboard.types.js';

function makeShift(
  overrides: Partial<DashboardOperationsShiftRecord> = {},
): DashboardOperationsShiftRecord {
  return {
    shiftId: 1,
    eventId: 1,
    shiftName: 'Morning Shift',
    eventTitle: 'Community Clean-up',
    eventStatus: 'UPCOMING',
    eventStartDate: new Date('2026-12-17T00:00:00Z'),
    shiftDate: new Date('2026-12-17T00:00:00Z'),
    startTime: new Date('1970-01-01T08:00:00Z'),
    endTime: new Date('1970-01-01T11:00:00Z'),
    quota: 10,
    assignedCount: 7,
    ...overrides,
  };
}

const now = new Date('2026-12-17T00:00:00Z');

describe('Operations Summary', () => {
  it('converts Vietnam shift start time to UTC', () => {
    expect(getShiftStartInstant(makeShift()).toISOString()).toBe('2026-12-17T01:00:00.000Z');
  });

  it('counts future shifts in upcoming events', () => {
    expect(isUpcomingShift(makeShift(), now)).toBe(true);
  });

  it('excludes shifts that have already started', () => {
    const atStart = new Date('2026-12-17T01:00:00Z');

    expect(isUpcomingShift(makeShift(), atStart)).toBe(false);
  });

  it('excludes events whose start date has passed', () => {
    const shift = makeShift({
      eventStartDate: new Date('2026-12-16T00:00:00Z'),
    });

    expect(isUpcomingShift(shift, now)).toBe(false);
  });

  it('uses the Vietnam calendar date near midnight', () => {
    const shift = makeShift({
      eventStartDate: new Date('2026-12-16T00:00:00Z'),
    });

    const vietnamMidnight = new Date('2026-12-16T17:00:00Z');

    expect(isUpcomingShift(shift, vietnamMidnight)).toBe(false);
  });

  it('only accepts UPCOMING event status', () => {
    for (const status of ['DRAFT', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] as const) {
      expect(isUpcomingShift(makeShift({ eventStatus: status }), now)).toBe(false);
    }
  });

  it('detects understaffed upcoming shifts', () => {
    expect(isUnderstaffedShift(makeShift(), now)).toBe(true);
  });

  it('excludes fully staffed and overstaffed shifts', () => {
    for (const assignedCount of [10, 12]) {
      expect(isUnderstaffedShift(makeShift({ assignedCount }), now)).toBe(false);
    }
  });

  it('aggregates all three metrics correctly', () => {
    const shifts = [
      makeShift({ shiftId: 1 }),

      makeShift({
        shiftId: 2,
        assignedCount: 10,
      }),

      makeShift({
        shiftId: 3,
        eventStatus: 'IN_PROGRESS',
      }),

      makeShift({
        shiftId: 4,
        eventStatus: 'COMPLETED',
      }),

      makeShift({
        shiftId: 5,
        eventStatus: 'CANCELLED',
      }),
    ];

    expect(buildOperationsSummary(shifts, now)).toEqual({
      totalShifts: 4,
      upcomingShifts: 2,
      understaffedShifts: 1,
    });
  });

  it('returns zero values for empty data', () => {
    expect(buildOperationsSummary([], now)).toEqual({
      totalShifts: 0,
      upcomingShifts: 0,
      understaffedShifts: 0,
    });
  });
});

describe('Operations Trends', () => {
  const range = normalizeDashboardDateRange({
    startDate: '2026-12-17',
    endDate: '2026-12-19',
  });

  const shifts = [
    makeShift({
      shiftId: 1,
      assignedCount: 7,
    }),

    makeShift({
      shiftId: 2,
      assignedCount: 10,
    }),

    makeShift({
      shiftId: 3,
      shiftDate: new Date('2026-12-18T00:00:00Z'),
      assignedCount: 5,
    }),

    makeShift({
      shiftId: 4,
      shiftDate: new Date('2026-12-19T00:00:00Z'),
      eventStatus: 'IN_PROGRESS',
    }),

    makeShift({
      shiftId: 5,
      shiftDate: new Date('2026-12-19T00:00:00Z'),
      eventStatus: 'CANCELLED',
    }),
  ];

  it('builds total shifts trend', () => {
    const result = buildOperationsTrends(range, shifts, now);

    expect(result.totalShifts.granularity).toBe('DAY');

    expect(result.totalShifts.points.map((point) => point.value)).toEqual([2, 1, 1]);
  });

  it('builds upcoming shifts trend', () => {
    const result = buildOperationsTrends(range, shifts, now);

    expect(result.upcomingShifts.points.map((point) => point.value)).toEqual([2, 1, 0]);
  });

  it('builds understaffed shifts trend', () => {
    const result = buildOperationsTrends(range, shifts, now);

    expect(result.understaffedShifts.points.map((point) => point.value)).toEqual([1, 1, 0]);
  });

  it('returns zero-filled trends for empty data', () => {
    const result = buildOperationsTrends(range, [], now);

    for (const series of [result.totalShifts, result.upcomingShifts, result.understaffedShifts]) {
      expect(series.points.map((point: { value: number | null }) => point.value)).toEqual([
        0, 0, 0,
      ]);
    }
  });

  it('matches trend totals with summary metrics', () => {
    const result = buildOperationsTrends(range, shifts, now);

    const summary = buildOperationsSummary(shifts, now);

    const sum = (points: { value: number | null }[]) =>
      points.reduce((total, point) => total + (point.value ?? 0), 0);

    expect(sum(result.totalShifts.points)).toBe(summary.totalShifts);

    expect(sum(result.upcomingShifts.points)).toBe(summary.upcomingShifts);

    expect(sum(result.understaffedShifts.points)).toBe(summary.understaffedShifts);
  });
});

describe('Weekly Activity Heatmap', () => {
  it('maps Monday and Sunday correctly', () => {
    expect(getHeatmapDay(new Date('2026-12-14T00:00:00Z'))).toBe('MONDAY');

    expect(getHeatmapDay(new Date('2026-12-20T00:00:00Z'))).toBe('SUNDAY');
  });

  it('classifies time slot boundaries correctly', () => {
    const cases = [
      ['00:00:00', 'MORNING'],
      ['11:59:59', 'MORNING'],
      ['12:00:00', 'AFTERNOON'],
      ['17:59:59', 'AFTERNOON'],
      ['18:00:00', 'EVENING'],
      ['23:59:59', 'EVENING'],
    ];

    for (const [time, expected] of cases) {
      expect(getHeatmapTimeSlot(new Date(`1970-01-01T${time}Z`))).toBe(expected);
    }
  });

  it('returns 21 unique cells for empty data', () => {
    const result = buildWeeklyActivityHeatmap([]);

    expect(result).toHaveLength(21);

    expect(result.every((cell) => cell.count === 0)).toBe(true);

    const keys = result.map((cell) => `${cell.dayOfWeek}:${cell.timeSlot}`);

    expect(new Set(keys).size).toBe(21);
  });

  it('aggregates shifts in the same weekday and slot', () => {
    const result = buildWeeklyActivityHeatmap([
      makeShift({
        shiftId: 1,
        shiftDate: new Date('2026-12-14T00:00:00Z'),
        startTime: new Date('1970-01-01T08:00:00Z'),
      }),
      makeShift({
        shiftId: 2,
        shiftDate: new Date('2026-12-21T00:00:00Z'),
        startTime: new Date('1970-01-01T09:00:00Z'),
      }),
      makeShift({
        shiftId: 3,
        shiftDate: new Date('2026-12-14T00:00:00Z'),
        startTime: new Date('1970-01-01T14:00:00Z'),
      }),
    ]);

    expect(
      result.find((cell) => cell.dayOfWeek === 'MONDAY' && cell.timeSlot === 'MORNING')?.count,
    ).toBe(2);

    expect(
      result.find((cell) => cell.dayOfWeek === 'MONDAY' && cell.timeSlot === 'AFTERNOON')?.count,
    ).toBe(1);
  });

  it('excludes cancelled events', () => {
    const result = buildWeeklyActivityHeatmap([
      makeShift({
        eventStatus: 'CANCELLED',
      }),
    ]);

    expect(result.every((cell) => cell.count === 0)).toBe(true);
  });

  it('matches heatmap total with summary total shifts', () => {
    const shifts = [
      makeShift({ shiftId: 1 }),
      makeShift({
        shiftId: 2,
        eventStatus: 'COMPLETED',
      }),
      makeShift({
        shiftId: 3,
        eventStatus: 'IN_PROGRESS',
      }),
      makeShift({
        shiftId: 4,
        eventStatus: 'CANCELLED',
      }),
    ];

    const result = buildWeeklyActivityHeatmap(shifts);

    const total = result.reduce((sum, cell) => sum + cell.count, 0);

    expect(total).toBe(buildOperationsSummary(shifts, now).totalShifts);

    expect(total).toBe(3);
  });
});

describe('Attention Required', () => {
  it('returns only upcoming understaffed shifts', () => {
    const result = buildAttentionRequired(
      [
        makeShift({ shiftId: 1 }),

        makeShift({
          shiftId: 2,
          assignedCount: 10,
        }),

        makeShift({
          shiftId: 3,
          eventStatus: 'IN_PROGRESS',
        }),

        makeShift({
          shiftId: 4,
          eventStatus: 'CANCELLED',
        }),

        makeShift({
          shiftId: 5,
          eventStatus: 'COMPLETED',
        }),

        makeShift({
          shiftId: 6,
          startTime: new Date('1970-01-01T06:00:00Z'),
        }),
      ],
      5,
      now,
    );

    expect(result.totalCount).toBe(1);

    expect(result.items.map((item) => item.shiftId)).toEqual([1]);
  });

  it('calculates missing count and staffing rate', () => {
    const result = buildAttentionRequired(
      [
        makeShift({
          quota: 10,
          assignedCount: 7,
        }),
      ],
      5,
      now,
    );

    expect(result.items[0]).toMatchObject({
      quota: 10,
      assignedCount: 7,
      missingCount: 3,
      staffingRate: 70,
    });
  });

  it('sorts shifts by earliest start time', () => {
    const result = buildAttentionRequired(
      [
        makeShift({
          shiftId: 1,
          shiftDate: new Date('2026-12-18T00:00:00Z'),
        }),

        makeShift({
          shiftId: 2,
          startTime: new Date('1970-01-01T14:00:00Z'),
        }),

        makeShift({
          shiftId: 3,
          startTime: new Date('1970-01-01T08:00:00Z'),
        }),
      ],
      5,
      now,
    );

    expect(result.items.map((item) => item.shiftId)).toEqual([3, 2, 1]);
  });

  it('prioritizes larger shortages for equal start times', () => {
    const result = buildAttentionRequired(
      [
        makeShift({
          shiftId: 1,
          assignedCount: 7,
        }),

        makeShift({
          shiftId: 2,
          assignedCount: 3,
        }),

        makeShift({
          shiftId: 3,
          assignedCount: 3,
        }),
      ],
      5,
      now,
    );

    expect(result.items.map((item) => item.shiftId)).toEqual([2, 3, 1]);
  });

  it('applies limit without changing total count', () => {
    const shifts = Array.from({ length: 8 }, (_, index) => makeShift({ shiftId: index + 1 }));

    const result = buildAttentionRequired(shifts, 3, now);

    expect(result.totalCount).toBe(8);
    expect(result.items).toHaveLength(3);
  });

  it('returns empty items when no shifts require attention', () => {
    const result = buildAttentionRequired([], 5, now);

    expect(result).toEqual({
      totalCount: 0,
      items: [],
    });
  });

  it('matches total count with understaffed summary', () => {
    const shifts = [
      makeShift({ shiftId: 1 }),

      makeShift({
        shiftId: 2,
        assignedCount: 10,
      }),

      makeShift({
        shiftId: 3,
        assignedCount: 0,
      }),
    ];

    const result = buildAttentionRequired(shifts, 5, now);

    const summary = buildOperationsSummary(shifts, now);

    expect(result.totalCount).toBe(summary.understaffedShifts);
  });
});
