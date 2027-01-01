import type { Prisma } from '@prisma/client';
import { DEMO_MARKER_PREFIX } from './seed-events.js';

export type RefreshScope = 'demo' | 'qr' | 'rebuild';

export async function previewRefresh(tx: Prisma.TransactionClient, scope: RefreshScope) {
  const where: Prisma.EventWhereInput =
    scope === 'rebuild'
      ? {}
      : scope === 'qr'
        ? {
            description: {
              startsWith: `${DEMO_MARKER_PREFIX}QR-`,
            },
          }
        : {
            OR: [
              {
                description: {
                  startsWith: DEMO_MARKER_PREFIX,
                },
              },
              {
                description: {
                  startsWith: '[seed:CVC-6:',
                },
              },
            ],
          };

  const events = await tx.event.findMany({
    where,
    select: { id: true },
  });

  const eventIds = events.map(({ id }) => id);

  const shifts = await tx.shift.findMany({
    where: { eventId: { in: eventIds } },
    select: { id: true },
  });

  const shiftIds = shifts.map(({ id }) => id);

  const notifications = await tx.notification.findMany({
    where: { eventId: { in: eventIds } },
    select: { id: true },
  });

  const notificationIds = notifications.map(({ id }) => id);

  const counts = {
    users: 0,
    volunteer_skills: scope === 'rebuild' ? await tx.volunteerSkill.count() : 0,
    coordinator_volunteers: scope === 'rebuild' ? await tx.coordinatorVolunteer.count() : 0,
    events: eventIds.length,
    shifts: shiftIds.length,
    schedules: await tx.schedule.count({
      where: { shiftId: { in: shiftIds } },
    }),
    attendances: await tx.attendance.count({
      where: { shiftId: { in: shiftIds } },
    }),
    shift_skills_required: await tx.shiftSkillRequired.count({
      where: { shiftId: { in: shiftIds } },
    }),
    notifications: notificationIds.length,
    notification_recipients: await tx.notificationRecipient.count({
      where: {
        notificationId: { in: notificationIds },
      },
    }),
  };

  console.log(`Refresh scope: ${scope}`);
  console.log('Records selected for deletion:');
  console.table(counts);

  return eventIds;
}

export async function refreshDemoData(
  tx: Prisma.TransactionClient,
  scope: RefreshScope,
): Promise<void> {
  const eventIds = await previewRefresh(tx, scope);

  if (scope === 'rebuild') {
    await tx.coordinatorVolunteer.deleteMany();
    await tx.volunteerSkill.deleteMany();
  }

  if (eventIds.length === 0) return;

  const result = await tx.event.deleteMany({
    where: { id: { in: eventIds } },
  });

  console.log(`Removed ${result.count} demo events.`);
}
