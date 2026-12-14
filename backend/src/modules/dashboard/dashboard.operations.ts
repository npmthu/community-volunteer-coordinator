import { buildCountTrend } from './dashboard.trend.js';

import type {
  DashboardOperationsShiftRecord,
  DashboardOperationsSummary,
  DashboardAttentionItem,
  DashboardAttentionResult,
  DashboardOperationsTrends,
  DashboardHeatmapDay,
  DashboardHeatmapTimeSlot,
  DashboardHeatmapCell,
  DashboardDateRange,
} from './dashboard.types.js';

const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000;

function getVietnamDateKey(now: Date): string {
  return new Date(now.getTime() + VIETNAM_OFFSET_MS).toISOString().slice(0, 10);
}

export function getShiftStartInstant(shift: DashboardOperationsShiftRecord): Date {
  return new Date(
    Date.UTC(
      shift.shiftDate.getUTCFullYear(),
      shift.shiftDate.getUTCMonth(),
      shift.shiftDate.getUTCDate(),
      shift.startTime.getUTCHours(),
      shift.startTime.getUTCMinutes(),
      shift.startTime.getUTCSeconds(),
      shift.startTime.getUTCMilliseconds(),
    ) - VIETNAM_OFFSET_MS,
  );
}

export function isUpcomingShift(shift: DashboardOperationsShiftRecord, now: Date): boolean {
  const today = getVietnamDateKey(now);

  const eventStartDate = shift.eventStartDate.toISOString().slice(0, 10);

  return (
    shift.eventStatus === 'UPCOMING' &&
    eventStartDate >= today &&
    getShiftStartInstant(shift).getTime() > now.getTime()
  );
}

export function isUnderstaffedShift(shift: DashboardOperationsShiftRecord, now: Date): boolean {
  return isUpcomingShift(shift, now) && shift.assignedCount < shift.quota;
}

export function buildOperationsSummary(
  shifts: DashboardOperationsShiftRecord[],
  now: Date = new Date(),
): DashboardOperationsSummary {
  const validShifts = shifts.filter((shift) => shift.eventStatus !== 'CANCELLED');

  const upcomingShifts = validShifts.filter((shift) => isUpcomingShift(shift, now));

  const understaffedShifts = upcomingShifts.filter((shift) => shift.assignedCount < shift.quota);

  return {
    totalShifts: validShifts.length,
    upcomingShifts: upcomingShifts.length,
    understaffedShifts: understaffedShifts.length,
  };
}

export function buildOperationsTrends(
  range: DashboardDateRange,
  shifts: DashboardOperationsShiftRecord[],
  now: Date = new Date(),
): DashboardOperationsTrends {
  const validShifts = shifts.filter((shift) => shift.eventStatus !== 'CANCELLED');

  const upcomingShifts = validShifts.filter((shift) => isUpcomingShift(shift, now));

  const understaffedShifts = upcomingShifts.filter((shift) => isUnderstaffedShift(shift, now));

  return {
    totalShifts: buildCountTrend(
      range,
      validShifts.map((shift) => shift.shiftDate),
    ),

    upcomingShifts: buildCountTrend(
      range,
      upcomingShifts.map((shift) => shift.shiftDate),
    ),

    understaffedShifts: buildCountTrend(
      range,
      understaffedShifts.map((shift) => shift.shiftDate),
    ),
  };
}

const HEATMAP_DAYS: DashboardHeatmapDay[] = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
];

const HEATMAP_TIME_SLOTS: DashboardHeatmapTimeSlot[] = ['MORNING', 'AFTERNOON', 'EVENING'];

export function getHeatmapDay(shiftDate: Date): DashboardHeatmapDay {
  const index = (shiftDate.getUTCDay() + 6) % 7;

  return HEATMAP_DAYS[index]!;
}

export function getHeatmapTimeSlot(startTime: Date): DashboardHeatmapTimeSlot {
  const hour = startTime.getUTCHours();

  if (hour < 12) {
    return 'MORNING';
  }

  if (hour < 18) {
    return 'AFTERNOON';
  }

  return 'EVENING';
}

export function buildWeeklyActivityHeatmap(
  shifts: DashboardOperationsShiftRecord[],
): DashboardHeatmapCell[] {
  const counts = new Map<string, number>();

  for (const shift of shifts) {
    if (shift.eventStatus === 'CANCELLED') {
      continue;
    }

    const day = getHeatmapDay(shift.shiftDate);

    const slot = getHeatmapTimeSlot(shift.startTime);

    const key = `${day}:${slot}`;

    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return HEATMAP_TIME_SLOTS.flatMap((timeSlot) =>
    HEATMAP_DAYS.map((dayOfWeek) => ({
      dayOfWeek,
      timeSlot,
      count: counts.get(`${dayOfWeek}:${timeSlot}`) ?? 0,
    })),
  );
}

export function buildAttentionRequired(
  shifts: DashboardOperationsShiftRecord[],
  limit: number = 5,
  now: Date = new Date(),
): DashboardAttentionResult {
  const understaffedShifts = shifts.filter((shift) => isUnderstaffedShift(shift, now));

  const sortedShifts = understaffedShifts.sort((a, b) => {
    const startDifference = getShiftStartInstant(a).getTime() - getShiftStartInstant(b).getTime();

    if (startDifference !== 0) {
      return startDifference;
    }

    const missingA = a.quota - a.assignedCount;
    const missingB = b.quota - b.assignedCount;

    if (missingA !== missingB) {
      return missingB - missingA;
    }

    return a.shiftId - b.shiftId;
  });

  const items: DashboardAttentionItem[] = sortedShifts.slice(0, limit).map((shift) => ({
    shiftId: shift.shiftId,
    eventId: shift.eventId,
    eventTitle: shift.eventTitle,
    shiftName: shift.shiftName,

    shiftDate: shift.shiftDate.toISOString().slice(0, 10),

    startTime: shift.startTime.toISOString().slice(11, 19),

    endTime: shift.endTime.toISOString().slice(11, 19),

    quota: shift.quota,
    assignedCount: shift.assignedCount,

    missingCount: shift.quota - shift.assignedCount,

    staffingRate: Math.round((shift.assignedCount / shift.quota) * 10000) / 100,
  }));

  return {
    totalCount: understaffedShifts.length,
    items,
  };
}
