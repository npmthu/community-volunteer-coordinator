import {
  AttendanceStatus,
  DeliveryStatus,
  EventStatus,
  NotificationType,
  type Event,
  type Prisma,
} from '@prisma/client';
import { demoMarker, pick, type DemoEventGroup } from './seed-events.js';

const MINUTE_MS = 60_000;

interface NotificationFixture {
  key: string;
  subject: string;
  message: string;
  type: NotificationType | null;
  system: boolean;
  recipientIds: number[];
}

const deliveryStatuses = [
  DeliveryStatus.SENT,
  DeliveryStatus.SENT,
  DeliveryStatus.PENDING,
  DeliveryStatus.FAILED,
] as const;

async function createNotification(
  tx: Prisma.TransactionClient,
  event: Event,
  fixture: NotificationFixture,
  now: Date,
  offset: number,
): Promise<void> {
  if (fixture.recipientIds.length === 0) return;

  const marker = demoMarker(`NOTIFICATION-${fixture.key}`);

  const existing = await tx.notification.findMany({
    where: {
      eventId: event.id,
      message: { startsWith: marker },
    },
    select: { id: true },
    take: 2,
  });

  if (existing.length > 1) {
    throw new Error(`Duplicate notification fixture: ${fixture.key}`);
  }

  if (existing[0]) return;

  const createdAt = new Date(now.getTime() - 15 * MINUTE_MS);

  const notification = await tx.notification.create({
    data: {
      eventId: event.id,
      coordinatorId: fixture.system ? null : event.coordinatorId,
      subject: fixture.subject,
      message: `${marker} ${fixture.message}`,
      type: fixture.type,
      createdAt,
    },
  });

  const recipientIds = [...new Set(fixture.recipientIds)];

  await tx.notificationRecipient.createMany({
    data: recipientIds.map((recipientId, index) => {
      const deliveryStatus = fixture.system ? null : pick(deliveryStatuses, offset + index);

      const sent = deliveryStatus === DeliveryStatus.SENT;
      const failed = deliveryStatus === DeliveryStatus.FAILED;

      return {
        notificationId: notification.id,
        recipientId,
        deliveryStatus,
        sentAt: sent ? createdAt : null,
        failureReason: failed ? 'Simulated SMTP delivery failure' : null,
        readAt: (sent || fixture.system) && index % 2 === 0 ? now : null,
      };
    }),
    skipDuplicates: true,
  });
}

export async function seedDemoNotifications(
  tx: Prisma.TransactionClient,
  groups: DemoEventGroup[],
  now: Date,
): Promise<void> {
  for (const [index, group] of groups.entries()) {
    const { event, shifts } = group;

    if (event.status === EventStatus.DRAFT || event.status === EventStatus.CANCELLED) {
      continue;
    }

    const schedules = await tx.schedule.findMany({
      where: {
        shiftId: { in: shifts.map((shift) => shift.id) },
        isAssigned: true,
      },
      select: {
        volunteerId: true,
        attendance: {
          select: { status: true },
        },
      },
      orderBy: { volunteerId: 'asc' },
    });

    const assignedIds = [...new Set(schedules.map((item) => item.volunteerId))].slice(0, 12);

    const presentIds = [
      ...new Set(
        schedules
          .filter((item) => item.attendance?.status === AttendanceStatus.PRESENT)
          .map((item) => item.volunteerId),
      ),
    ].slice(0, 12);

    const fixtures: NotificationFixture[] = [];

    if (event.status === EventStatus.UPCOMING) {
      fixtures.push({
        key: 'REMINDER',
        subject: 'Upcoming volunteer event reminder',
        message: `Please prepare for ${event.title} and review your assigned shifts.`,
        type: NotificationType.BEFORE_EVENT,
        system: false,
        recipientIds: assignedIds,
      });
    }

    if (event.status === EventStatus.COMPLETED) {
      fixtures.push({
        key: 'THANK-YOU',
        subject: 'Thank you for volunteering',
        message: `Thank you for participating in ${event.title}. Your contribution is appreciated.`,
        type: NotificationType.THANK_YOU,
        system: false,
        recipientIds: presentIds,
      });
    }

    fixtures.push({
      key: 'SYSTEM-UPDATE',
      subject: 'Volunteer event information',
      message: `Please review your participation details for ${event.title}.`,
      type: null,
      system: true,
      recipientIds: assignedIds,
    });

    for (const fixture of fixtures) {
      await createNotification(tx, event, fixture, now, index);
    }
  }
}
