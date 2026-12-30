import type { EventStatus, PrismaClient } from '@prisma/client';

export type ShiftWindow = {
  shiftDate: Date;
  startTime: Date;
  endTime: Date;
};

export interface SyncEventStatusesResult {
  scanned: number;
  updatedCount: number;
}

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function toVnDateParts(date: Date) {
  const shifted = new Date(date.getTime() + VN_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth(),
    day: shifted.getUTCDate(),
  };
}

function buildShiftInstant(shiftDate: Date, timePart: Date): Date {
  const { year, month, day } = toVnDateParts(shiftDate);
  const hours = timePart.getUTCHours();
  const minutes = timePart.getUTCMinutes();
  const seconds = timePart.getUTCSeconds();
  const ms = timePart.getUTCMilliseconds();

  return new Date(Date.UTC(year, month, day, hours, minutes, seconds, ms) - VN_OFFSET_MS);
}

function toStartOfVnDay(date: Date): Date {
  const { year, month, day } = toVnDateParts(date);
  return new Date(Date.UTC(year, month, day, 0, 0, 0, 0) - VN_OFFSET_MS);
}

function toEndOfVnDay(date: Date): Date {
  const { year, month, day } = toVnDateParts(date);
  return new Date(Date.UTC(year, month, day, 23, 59, 59, 999) - VN_OFFSET_MS);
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
  let start = toStartOfVnDay(params.fallbackStart);
  let end = toEndOfVnDay(params.fallbackEnd);

  if (params.shifts.length > 0) {
    const windows = params.shifts.map((s) => {
      const shiftStart = buildShiftInstant(s.shiftDate, s.startTime);
      let shiftEnd = buildShiftInstant(s.shiftDate, s.endTime);
      if (shiftEnd.getTime() <= shiftStart.getTime()) {
        shiftEnd = new Date(shiftEnd.getTime() + DAY_MS);
      }
      return { start: shiftStart.getTime(), end: shiftEnd.getTime() };
    });

    start = new Date(Math.min(...windows.map((w) => w.start)));
    end = new Date(Math.max(...windows.map((w) => w.end)));
  }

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
      shifts: event.shifts,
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
