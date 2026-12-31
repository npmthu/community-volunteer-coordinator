import type { PrismaClient } from '@prisma/client';
import { createCoordinatorNotificationHelpers } from './notifications.coordinator.js';

export interface NotificationCronOptions {
  now?: () => Date;
  understaffedLookaheadHours?: number; // ví dụ 24h
  reminderWindowHours?: number; // ví dụ 48h
}

export interface StartNotificationsCronOptions extends NotificationCronOptions {
  prisma: PrismaClient;
  intervalMs?: number;
}

export function createNotificationsCron(prisma: PrismaClient) {
  const helpers = createCoordinatorNotificationHelpers(prisma);

  async function runUnderstaffedShiftsCheck(opts: NotificationCronOptions = {}) {
    const now = (opts.now ?? (() => new Date()))();
    const lookaheadMs = (opts.understaffedLookaheadHours ?? 24) * 60 * 60 * 1000;
    const horizon = new Date(now.getTime() + lookaheadMs);

    const shifts = await prisma.shift.findMany({
      where: {
        shiftDate: { gte: now, lte: horizon },
        event: {
          status: { in: ['UPCOMING', 'IN_PROGRESS'] },
        },
      },
      include: {
        event: { select: { id: true, coordinatorId: true, title: true } },
        schedules: {
          where: { isAssigned: true },
          select: { volunteerId: true },
        },
      },
    });

    let notified = 0;
    for (const shift of shifts) {
      if (shift.quota <= 0) continue;
      const assignedCount = shift.schedules.length;
      if (assignedCount >= shift.quota) continue;

      try {
        const created = await helpers.notifyUnderstaffedShift({
          eventId: shift.event.id,
          coordinatorId: shift.event.coordinatorId,
          shiftId: shift.id,
          shiftLabel: shift.shiftName || `Shift #${shift.id}`,
          assignedCount,
          quota: shift.quota,
          startsAtIso: shift.shiftDate.toISOString(),
        });
        if (created) notified += 1;
      } catch (err) {
        console.warn('[notifications-cron] understaffed notify failed:', {
          shiftId: shift.id,
          err,
        });
      }
    }

    return { scanned: shifts.length, notified };
  }

  async function runPreEventRemindersCheck(opts: NotificationCronOptions = {}) {
    const now = (opts.now ?? (() => new Date()))();
    const windowMs = (opts.reminderWindowHours ?? 48) * 60 * 60 * 1000;
    const horizon = new Date(now.getTime() + windowMs);

    const events = await prisma.event.findMany({
      where: {
        status: 'UPCOMING',
        startDate: { gte: now, lte: horizon },
      },
      include: {
        shifts: { select: { id: true, quota: true } },
      },
    });

    let notified = 0;
    for (const ev of events) {
      const totalQuota = ev.shifts.reduce((sum, s) => sum + s.quota, 0);
      try {
        const created = await helpers.notifyPreEventReminder({
          eventId: ev.id,
          coordinatorId: ev.coordinatorId,
          eventTitle: ev.title,
          windowLabel: `${opts.reminderWindowHours ?? 48}h`,
          checklistSummary: `Event "${ev.title}" has ${ev.shifts.length} shift(s) (total quota ${totalQuota}). Verify roster & checklist before start.`,
        });
        if (created) notified += 1;
      } catch (err) {
        console.warn('[notifications-cron] reminder notify failed:', { eventId: ev.id, err });
      }
    }

    return { scanned: events.length, notified };
  }

  return { runUnderstaffedShiftsCheck, runPreEventRemindersCheck };
}

export function startNotificationsCron(options: StartNotificationsCronOptions) {
  const { prisma, intervalMs = 15 * 60 * 1000, ...checkOpts } = options;
  const cron = createNotificationsCron(prisma);
  let stopped = false;

  const runOnce = async () => {
    if (stopped) return;
    try {
      const [understaffed, reminders] = await Promise.all([
        cron.runUnderstaffedShiftsCheck(checkOpts),
        cron.runPreEventRemindersCheck(checkOpts),
      ]);
      console.log('[notifications-cron]', { understaffed, reminders });
    } catch (err) {
      console.warn('[notifications-cron] failed:', err);
    }
  };

  void runOnce();
  const timer = setInterval(() => void runOnce(), intervalMs);
  timer.unref?.();

  return () => {
    stopped = true;
    clearInterval(timer);
  };
}
