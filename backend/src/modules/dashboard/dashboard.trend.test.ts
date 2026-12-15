import { describe, expect, it } from 'vitest';

import { normalizeDashboardDateRange } from './dashboard.time.js';

import { buildCountTrend, buildAttendanceRateTrend } from './dashboard.trend.js';

function date(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function createRange(startDate: string, endDate: string) {
  return normalizeDashboardDateRange({
    startDate,
    endDate,
  });
}

describe('Dashboard Trend Aggregation', () => {
  describe('buildCountTrend', () => {
    it('TC01 - should aggregate counts by day', () => {
      const range = createRange('2026-12-01', '2026-12-03');

      const result = buildCountTrend(range, [
        date('2026-12-01'),
        date('2026-12-01'),
        date('2026-12-03'),
      ]);

      expect(result.granularity).toBe('DAY');

      expect(result.points.map((point) => point.value)).toEqual([2, 0, 1]);
    });

    it('TC02 - should aggregate counts by week', () => {
      const range = createRange('2026-12-07', '2027-01-17');

      const result = buildCountTrend(range, [
        date('2026-12-07'),
        date('2026-12-13'),
        date('2026-12-14'),
      ]);

      expect(result.granularity).toBe('WEEK');

      expect(result.points.map((point) => point.value)).toEqual([2, 1, 0, 0, 0, 0]);
    });

    it('TC03 - should aggregate counts by month', () => {
      const range = createRange('2026-01-01', '2026-04-30');

      const result = buildCountTrend(range, [
        date('2026-01-10'),
        date('2026-01-20'),
        date('2026-03-15'),
      ]);

      expect(result.granularity).toBe('MONTH');

      expect(result.points.map((point) => point.value)).toEqual([2, 0, 1, 0]);
    });

    it('TC04 - should aggregate counts by year', () => {
      const range = createRange('2024-01-01', '2026-12-31');

      const result = buildCountTrend(range, [
        date('2024-05-10'),
        date('2024-06-20'),
        date('2026-03-15'),
      ]);

      expect(result.granularity).toBe('YEAR');

      expect(result.points.map((point) => point.value)).toEqual([2, 0, 1]);
    });

    it('TC05 - should return zero for empty buckets', () => {
      const range = createRange('2026-12-01', '2026-12-03');

      const result = buildCountTrend(range, [date('2026-12-01'), date('2026-12-03')]);

      expect(result.points[1]?.value).toBe(0);
    });

    it('TC06 - should handle an empty dataset', () => {
      const range = createRange('2026-12-01', '2026-12-03');

      const result = buildCountTrend(range, []);

      expect(result.points.map((point) => point.value)).toEqual([0, 0, 0]);
    });

    it('TC07 - should include the start date', () => {
      const range = createRange('2026-12-01', '2026-12-03');

      const result = buildCountTrend(range, [date('2026-12-01')]);

      expect(result.points[0]?.value).toBe(1);
    });

    it('TC08 - should include the end date', () => {
      const range = createRange('2026-12-01', '2026-12-03');

      const result = buildCountTrend(range, [date('2026-12-03')]);

      expect(result.points[2]?.value).toBe(1);
    });

    it('TC09 - should exclude dates outside the range', () => {
      const range = createRange('2026-12-01', '2026-12-03');

      const result = buildCountTrend(range, [
        date('2026-11-30'),
        date('2026-12-02'),
        date('2026-12-04'),
      ]);

      expect(result.points.map((point) => point.value)).toEqual([0, 1, 0]);
    });
  });

  describe('buildAttendanceRateTrend', () => {
    const range = createRange('2026-12-01', '2026-12-01');

    it('TC10 - should calculate attendance rate correctly', () => {
      const result = buildAttendanceRateTrend(range, [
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
      ]);

      expect(result.points[0]?.value).toBe(66.67);
    });

    it('TC11 - should exclude pending attendance', () => {
      const result = buildAttendanceRateTrend(range, [
        {
          shiftDate: date('2026-12-01'),
          status: 'PRESENT',
        },
        {
          shiftDate: date('2026-12-01'),
          status: 'ABSENT',
        },
        {
          shiftDate: date('2026-12-01'),
          status: 'PENDING',
        },
      ]);

      expect(result.points[0]?.value).toBe(50);
    });

    it('TC12 - should return null without finalized attendance', () => {
      const result = buildAttendanceRateTrend(range, [
        {
          shiftDate: date('2026-12-01'),
          status: 'PENDING',
        },
      ]);

      expect(result.points[0]?.value).toBeNull();

      const emptyResult = buildAttendanceRateTrend(range, []);

      expect(emptyResult.points[0]?.value).toBeNull();
    });

    it('TC13 - should return zero when all are absent', () => {
      const result = buildAttendanceRateTrend(range, [
        {
          shiftDate: date('2026-12-01'),
          status: 'ABSENT',
        },
        {
          shiftDate: date('2026-12-01'),
          status: 'ABSENT',
        },
      ]);

      expect(result.points[0]?.value).toBe(0);
    });

    it('TC14 - should return 100 when all are present', () => {
      const result = buildAttendanceRateTrend(range, [
        {
          shiftDate: date('2026-12-01'),
          status: 'PRESENT',
        },
        {
          shiftDate: date('2026-12-01'),
          status: 'PRESENT',
        },
      ]);

      expect(result.points[0]?.value).toBe(100);
    });
  });

  describe('Trend Point Structure', () => {
    it('TC15 - should return the correct trend point structure', () => {
      const range = createRange('2026-12-01', '2026-12-01');

      const result = buildCountTrend(range, [date('2026-12-01')]);

      expect(result).toEqual({
        granularity: 'DAY',
        points: [
          {
            key: '2026-12-01',
            label: 'Dec 1',
            startDate: '2026-12-01',
            endDate: '2026-12-01',
            value: 1,
          },
        ],
      });
    });
  });
});
