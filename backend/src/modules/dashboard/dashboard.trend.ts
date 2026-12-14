import type { DashboardVolunteerTrendRecord } from './dashboard.types.js';

import type {
  DashboardDateRange,
  DashboardTimeBucket,
  DashboardTrendPoint,
  DashboardTrendSeries,
} from './dashboard.types.js';

import { createDashboardTimeBuckets, calculateAttendanceRate } from './dashboard.time.js';

interface AttendanceTrendRecord {
  shiftDate: Date;
  status: 'PRESENT' | 'ABSENT' | 'PENDING';
}

function isDateInBucket(date: Date, bucket: DashboardTimeBucket): boolean {
  return date >= bucket.startDate && date < bucket.endExclusive;
}

function createTrendPoint(bucket: DashboardTimeBucket, value: number | null): DashboardTrendPoint {
  const endDate = new Date(bucket.endExclusive);

  endDate.setUTCDate(endDate.getUTCDate() - 1);

  return {
    key: bucket.key,
    label: bucket.label,
    startDate: bucket.startDate.toISOString().slice(0, 10),
    endDate: endDate.toISOString().slice(0, 10),
    value,
  };
}

export function buildCountTrend(range: DashboardDateRange, dates: Date[]): DashboardTrendSeries {
  const buckets = createDashboardTimeBuckets(range);

  const points = buckets.map((bucket) => {
    const count = dates.filter((date) => isDateInBucket(date, bucket)).length;

    return createTrendPoint(bucket, count);
  });

  return {
    granularity: range.granularity,
    points,
  };
}

export function buildAttendanceRateTrend(
  range: DashboardDateRange,
  records: AttendanceTrendRecord[],
): DashboardTrendSeries {
  const buckets = createDashboardTimeBuckets(range);

  const points = buckets.map((bucket) => {
    const bucketRecords = records.filter((record) => isDateInBucket(record.shiftDate, bucket));

    const present = bucketRecords.filter((record) => record.status === 'PRESENT').length;

    const absent = bucketRecords.filter((record) => record.status === 'ABSENT').length;

    const rate = calculateAttendanceRate(present, absent);

    return createTrendPoint(bucket, rate);
  });

  return {
    granularity: range.granularity,
    points,
  };
}

// Count distinct volunteers inside each time bucket.

export function buildDistinctVolunteerTrend(
  range: DashboardDateRange,
  records: DashboardVolunteerTrendRecord[],
): DashboardTrendSeries {
  const buckets = createDashboardTimeBuckets(range);

  return {
    granularity: range.granularity,

    points: buckets.map((bucket) => {
      const volunteerIds = new Set<number>();

      for (const record of records) {
        if (record.shiftDate >= bucket.startDate && record.shiftDate < bucket.endExclusive) {
          volunteerIds.add(record.volunteerId);
        }
      }

      const endDate = new Date(bucket.endExclusive);
      endDate.setUTCDate(endDate.getUTCDate() - 1);

      return {
        key: bucket.key,
        label: bucket.label,
        startDate: bucket.startDate.toISOString().slice(0, 10),
        endDate: endDate.toISOString().slice(0, 10),
        value: volunteerIds.size,
      };
    }),
  };
}
