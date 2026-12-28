import type { NotificationType, PrismaClient } from '@prisma/client';

export interface CreateCoordinatorNotificationInput {
  eventId: number;
  recipientIds: number[];
  subject: string;
  message: string;
  type?: NotificationType | null;
  coordinatorId?: number | null;
  dedupeWindowMinutes?: number;
}

export interface UnderstaffedShiftInput {
  eventId: number;
  coordinatorId: number;
  shiftId: number;
  shiftLabel: string;
  assignedCount: number;
  quota: number;
  startsAtIso: string;
}

export interface PreEventReminderInput {
  eventId: number;
  coordinatorId: number;
  eventTitle: string;
  windowLabel: string;
  checklistSummary: string;
}

export interface SyncWebhookErrorInput {
  eventId: number;
  coordinatorId: number;
  source: string;
  errorSummary: string;
  dedupeBucket: string;
}

export function createCoordinatorNotificationHelpers(prisma: PrismaClient) {
  async function createCoordinatorNotification(input: CreateCoordinatorNotificationInput) {
    const uniqueRecipientIds = [...new Set(input.recipientIds)].filter((id) => id > 0);
    if (uniqueRecipientIds.length === 0) {
      return null;
    }

    const subject = input.subject.trim().slice(0, 150);
    const message = input.message.trim();

    if (input.dedupeWindowMinutes && input.dedupeWindowMinutes > 0) {
      const since = new Date(Date.now() - input.dedupeWindowMinutes * 60 * 1000);
      const existing = await prisma.notification.findFirst({
        where: {
          eventId: input.eventId,
          subject,
          createdAt: { gte: since },
        },
        select: { id: true },
      });
      if (existing) {
        return existing;
      }
    }

    return prisma.notification.create({
      data: {
        eventId: input.eventId,
        coordinatorId: input.coordinatorId ?? null,
        type: input.type ?? null,
        subject,
        message,
        recipients: {
          create: uniqueRecipientIds.map((recipientId) => ({
            recipientId,
            deliveryStatus: null,
            sentAt: new Date(),
            readAt: null,
          })),
        },
      },
      select: { id: true },
    });
  }

  return {
    createCoordinatorNotification,

    notifyUnderstaffedShift(input: UnderstaffedShiftInput) {
      if (input.assignedCount >= input.quota) {
        return Promise.resolve(null);
      }

      return createCoordinatorNotification({
        eventId: input.eventId,
        coordinatorId: input.coordinatorId,
        recipientIds: [input.coordinatorId],
        subject: `Understaffed shift #${input.shiftId} (${input.startsAtIso})`,
        message: `Shift "${input.shiftLabel}" has ${input.assignedCount}/${input.quota} volunteers before start.`,
        type: 'BEFORE_EVENT',
        dedupeWindowMinutes: 60,
      });
    },

    notifyPreEventReminder(input: PreEventReminderInput) {
      return createCoordinatorNotification({
        eventId: input.eventId,
        coordinatorId: input.coordinatorId,
        recipientIds: [input.coordinatorId],
        subject: `Pre-event reminder (${input.windowLabel}): ${input.eventTitle}`,
        message: input.checklistSummary,
        type: 'BEFORE_EVENT',
        dedupeWindowMinutes: 360,
      });
    },

    notifySyncWebhookError(input: SyncWebhookErrorInput) {
      return createCoordinatorNotification({
        eventId: input.eventId,
        coordinatorId: input.coordinatorId,
        recipientIds: [input.coordinatorId],
        subject: `Sync error [${input.source}] (${input.dedupeBucket})`,
        message: input.errorSummary,
        type: null,
        dedupeWindowMinutes: 30,
      });
    },
  };
}
