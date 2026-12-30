import type { EventStatus, PrismaClient } from '@prisma/client';

const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000;

export type ShiftWindow = { shiftDate?: Date; startTime: Date; endTime: Date };

export interface SyncEventStatusesResult {
  scanned: number;
  updatedCount: number;
}

function combineShiftInstant(shiftDate: Date | undefined, time: Date): Date {
  if (!shiftDate) {
    return time;
  }

  return new Date(
    Date.UTC(
      shiftDate.getUTCFullYear(),
      shiftDate.getUTCMonth(),
      shiftDate.getUTCDate(),
      time.getUTCHours(),
      time.getUTCMinutes(),
      time.getUTCSeconds(),
      time.getUTCMilliseconds(),
    ) - VIETNAM_OFFSET_MS,
  );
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
  let start = params.fallbackStart;
  let end = params.fallbackEnd;

  if (params.shifts.length > 0) {
    start = new Date(
      Math.min(
        ...params.shifts.map((s) => combineShiftInstant(s.shiftDate, s.startTime).getTime()),
      ),
    );
    end = new Date(
      Math.max(...params.shifts.map((s) => combineShiftInstant(s.shiftDate, s.endTime).getTime())),
    );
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
