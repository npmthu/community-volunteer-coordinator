import { describe, expect, it } from 'vitest';

import {
  calculateAttendanceRate,
  createDashboardTimeBuckets,
  getDashboardGranularity,
  normalizeDashboardDateRange,
  parseDashboardDate,
} from './dashboard.time.js';

describe('dashboard date validation', () => {
  it('accepts a valid date', () => {
    expect(parseDashboardDate('2026-12-01', 'startDate').toISOString()).toBe(
      '2026-12-01T00:00:00.000Z',
    );
  });

  it('rejects an invalid date format', () => {
    expect(() => parseDashboardDate('01/12/2026', 'startDate')).toThrow();
  });

  it('rejects a nonexistent calendar date', () => {
    expect(() => parseDashboardDate('2026-02-30', 'startDate')).toThrow();
  });

  it('rejects a reversed date range', () => {
    expect(() =>
      normalizeDashboardDateRange({
        startDate: '2026-12-31',
        endDate: '2026-12-01',
      }),
    ).toThrow();
  });

  it('includes the selected end date', () => {
    const range = normalizeDashboardDateRange({
      startDate: '2026-12-01',
      endDate: '2026-12-31',
    });

    expect(range.endExclusive.toISOString()).toBe('2027-01-01T00:00:00.000Z');
  });
});

describe('dashboard granularity', () => {
  it.each([
    [1, 'DAY'],
    [31, 'DAY'],
    [32, 'WEEK'],
    [93, 'WEEK'],
    [94, 'MONTH'],
    [366, 'MONTH'],
    [367, 'YEAR'],
  ])('groups %i days by %s', (days, expected) => {
    expect(getDashboardGranularity(days)).toBe(expected);
  });
});

describe('dashboard time buckets', () => {
  it('creates all daily buckets', () => {
    const range = normalizeDashboardDateRange({
      startDate: '2026-12-01',
      endDate: '2026-12-05',
    });

    const buckets = createDashboardTimeBuckets(range);

    expect(buckets).toHaveLength(5);

    expect(buckets.map((bucket) => bucket.key)).toEqual([
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
    ]);
  });

  it('handles a single-day range', () => {
    const range = normalizeDashboardDateRange({
      startDate: '2026-12-13',
      endDate: '2026-12-13',
    });

    expect(createDashboardTimeBuckets(range)).toHaveLength(1);
  });

  it('creates monthly buckets across a year boundary', () => {
    const range = normalizeDashboardDateRange({
      startDate: '2026-10-01',
      endDate: '2027-02-28',
    });

    const buckets = createDashboardTimeBuckets(range);

    expect(range.granularity).toBe('MONTH');
    expect(buckets).toHaveLength(5);

    expect(buckets.map((bucket) => bucket.key)).toEqual([
      '2026-10-01',
      '2026-11-01',
      '2026-12-01',
      '2027-01-01',
      '2027-02-01',
    ]);
  });

  it('does not extend beyond the selected range', () => {
    const range = normalizeDashboardDateRange({
      startDate: '2026-07-15',
      endDate: '2026-12-10',
    });

    const buckets = createDashboardTimeBuckets(range);

    expect(buckets[0]?.startDate.toISOString()).toBe('2026-07-15T00:00:00.000Z');

    expect(buckets.at(-1)?.endExclusive.toISOString()).toBe('2026-12-11T00:00:00.000Z');
  });

  it('aligns weekly buckets to Monday', () => {
    const range = normalizeDashboardDateRange({
      startDate: '2026-12-02',
      endDate: '2027-01-15',
    });

    const buckets = createDashboardTimeBuckets(range);

    expect(range.granularity).toBe('WEEK');

    expect(buckets[0]?.endExclusive.toISOString()).toBe('2026-12-07T00:00:00.000Z');
  });
});

describe('dashboard attendance rate', () => {
  it('calculates the attendance percentage', () => {
    expect(calculateAttendanceRate(80, 20)).toBe(80);
  });

  it('rounds to two decimal places', () => {
    expect(calculateAttendanceRate(2, 1)).toBe(66.67);
  });

  it('returns null when no attendance is finalized', () => {
    expect(calculateAttendanceRate(0, 0)).toBeNull();
  });

  it('returns zero when all volunteers are absent', () => {
    expect(calculateAttendanceRate(0, 10)).toBe(0);
  });

  it('returns 100 when all volunteers are present', () => {
    expect(calculateAttendanceRate(10, 0)).toBe(100);
  });
});
