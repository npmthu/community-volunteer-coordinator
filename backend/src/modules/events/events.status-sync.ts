import type { EventStatus, PrismaClient } from '@prisma/client';
import { shiftEndInstant, shiftStartInstant } from '../shifts/shifts.time.js';

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export type ShiftWindow = {
  shiftDate?: Date;
  startTime: Date;
  endTime: Date;
};

export interface SyncEventStatusesResult {
  scanned: number;
  updatedCount: number;
}

function toVnDateParts(date: Date) {
  const shifted = new Date(date.getTime() + VN_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth(),
    day: shifted.getUTCDate(),
  };
}

function buildShiftInstant(shiftDate: Date | undefined, timePart: Date): Date {
  if (!shiftDate) {
    return timePart;
  }

  const { year, month, day } = toVnDateParts(shiftDate);
  return new Date(
    Date.UTC(
      year,
      month,
      day,
      timePart.getUTCHours(),
      timePart.getUTCMinutes(),
      timePart.getUTCSeconds(),
      timePart.getUTCMilliseconds(),
    ) - VN_OFFSET_MS,
  );
}

function toStartOfVnDay(date: Date): Date {
  const { year, month, day } = toVnDateParts(date);
  return new Date(Date.UTC(year, month, day, 0, 0, 0, 0) - VN_OFFSET_MS);
}

function toEndOfVnDay(date: Date): Date {
  const { year, month, day } = toVnDateParts(date);
  return new Date(Date.UTC(year, month, day, 23, 59, 59, 999) - VN_OFFSET_MS);
}

function resolveShiftRange(shifts: ShiftWindow[]): { start: Date; end: Date } {
  let minStart = Number.POSITIVE_INFINITY;
  let maxEnd = Number.NEGATIVE_INFINITY;

  for (const shift of shifts) {
    const startMs = buildShiftInstant(shift.shiftDate, shift.startTime).getTime();
    let endMs = buildShiftInstant(shift.shiftDate, shift.endTime).getTime();

    if (endMs <= startMs) {
      endMs += DAY_MS;
    }

    if (startMs < minStart) minStart = startMs;
    if (endMs > maxEnd) maxEnd = endMs;
  }

  return {
    start: new Date(minStart),
    end: new Date(maxEnd),
  };
}

export function computeExpectedEventStatus(params: {
  current: EventStatus;
  shifts: ShiftWindow[];
  fallbackStart: Date;
  fallbackEnd: Date;
  now?: Date;
}): EventStatus {
  if (params.current !== 'UPCOMING' && params.current !== 'IN_PROGRESS') {
    return params.current;
  }

  const now = params.now ?? new Date();
  const { start, end } =
    params.shifts.length > 0
      ? resolveShiftRange(params.shifts)
      : {
          start: toStartOfVnDay(params.fallbackStart),
          end: toEndOfVnDay(params.fallbackEnd),
        };

  if (now < start) return 'UPCOMING';
  if (now <= end) return 'IN_PROGRESS';
  return 'COMPLETED';
}

export async function syncEventStatuses(
  prisma: PrismaClient,
  now = new Date(),
): Promise<SyncEventStatusesResult> {
  const candidates = await prisma.event.findMany({
    where: { status: { in: ['UPCOMING', 'IN_PROGRESS'] } },
    select: {
      id: true,
      status: true,
      startDate: true,
      endDate: true,
      shifts: { select: { shiftDate: true, startTime: true, endTime: true } },
    },
  });

  let updatedCount = 0;

  for (const event of candidates) {
    const nextStatus = computeExpectedEventStatus({
      current: event.status,
      shifts: event.shifts.map((shift) => ({
        startTime: shiftStartInstant(shift),
        endTime: shiftEndInstant(shift),
      })),
      fallbackStart: event.startDate,
      fallbackEnd: event.endDate,
      now,
    });

    if (nextStatus !== event.status) {
      await prisma.event.update({
        where: { id: event.id },
        data: { status: nextStatus },
      });
      updatedCount += 1;
    }
  }

  return { scanned: candidates.length, updatedCount };
}

export function startEventStatusCron(params: {
  prisma: PrismaClient;
  intervalMs?: number;
  runOnStart?: boolean;
}): () => void {
  const intervalMs = params.intervalMs ?? 5 * 60 * 1000;
  let isSyncing = false;
  let stopped = false;

  const tick = async (reason: 'startup' | 'interval') => {
    if (stopped || isSyncing) return;
    isSyncing = true;
    try {
      const result = await syncEventStatuses(params.prisma);
      if (result.updatedCount > 0) {
        console.log(
          `[events-status-cron] (${reason}) scanned=${result.scanned} updated=${result.updatedCount}`,
        );
      }
    } catch (error) {
      console.error(`[events-status-cron] (${reason}) failed:`, error);
    } finally {
      isSyncing = false;
    }
  };

  if (params.runOnStart ?? true) {
    void tick('startup');
  }

  const timer = setInterval(() => {
    void tick('interval');
  }, intervalMs);
  timer.unref?.();

  return () => {
    stopped = true;
    clearInterval(timer);
  };
}
