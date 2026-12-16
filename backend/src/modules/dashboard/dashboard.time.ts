import { badUserInput } from '../../lib/errors.js';

import type {
  DashboardDateRange,
  DashboardDateRangeInput,
  DashboardGranularity,
  DashboardTimeBucket,
} from './dashboard.types.js';

const DAY_MS = 24 * 60 * 60 * 1000;

export function parseDashboardDate(value: string, fieldName: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw badUserInput(`${fieldName} must use YYYY-MM-DD format.`);
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw badUserInput(`${fieldName} must be a valid date.`);
  }

  return date;
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date);

  result.setUTCDate(result.getUTCDate() + days);

  return result;
}

export function getDashboardGranularity(totalDays: number): DashboardGranularity {
  if (totalDays <= 31) {
    return 'DAY';
  }

  if (totalDays <= 93) {
    return 'WEEK';
  }

  if (totalDays <= 366) {
    return 'MONTH';
  }

  return 'YEAR';
}

export function normalizeDashboardDateRange(input: DashboardDateRangeInput): DashboardDateRange {
  const startDate = parseDashboardDate(input.startDate, 'startDate');

  const endDate = parseDashboardDate(input.endDate, 'endDate');

  if (startDate.getTime() > endDate.getTime()) {
    throw badUserInput('endDate must be on or after startDate.');
  }

  const endExclusive = addDays(endDate, 1);

  const totalDays = (endExclusive.getTime() - startDate.getTime()) / DAY_MS;

  return {
    startDate,
    endDate,
    endExclusive,
    granularity: getDashboardGranularity(totalDays),
  };
}

function getNextBucketBoundary(date: Date, granularity: DashboardGranularity): Date {
  switch (granularity) {
    case 'DAY':
      return addDays(date, 1);

    case 'WEEK': {
      const day = date.getUTCDay();

      const daysUntilNextMonday = day === 0 ? 1 : 8 - day;

      return addDays(date, daysUntilNextMonday);
    }

    case 'MONTH':
      return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1));

    case 'YEAR':
      return new Date(Date.UTC(date.getUTCFullYear() + 1, 0, 1));
  }
}

function formatBucketLabel(date: Date, granularity: DashboardGranularity): string {
  if (granularity === 'YEAR') {
    return String(date.getUTCFullYear());
  }

  if (granularity === 'MONTH') {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  }

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function createDashboardTimeBuckets(range: DashboardDateRange): DashboardTimeBucket[] {
  const buckets: DashboardTimeBucket[] = [];

  let cursor = new Date(range.startDate);

  while (cursor.getTime() < range.endExclusive.getTime()) {
    const nextBoundary = getNextBucketBoundary(cursor, range.granularity);

    const endExclusive = new Date(Math.min(nextBoundary.getTime(), range.endExclusive.getTime()));

    buckets.push({
      key: cursor.toISOString().slice(0, 10),
      label: formatBucketLabel(cursor, range.granularity),
      startDate: new Date(cursor),
      endExclusive,
    });

    cursor = endExclusive;
  }

  return buckets;
}

export function calculateAttendanceRate(present: number, absent: number): number | null {
  const total = present + absent;

  if (total === 0) {
    return null;
  }

  return Math.round((present / total) * 10000) / 100;
}
