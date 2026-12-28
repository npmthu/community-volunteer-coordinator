import { NotificationType, PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { forbidden, notFound, unauthenticated } from '../../lib/errors.js';
import { parseInput } from '../../lib/validation.js';
import type { AuthUser } from '../communications/communications.service.js';
import type { NotificationCategory as GqlNotificationCategory } from '../../generated/resolver-types.js';
import {
  createCoordinatorNotificationHelpers,
  type CreateCoordinatorNotificationInput,
  type PreEventReminderInput,
  type SyncWebhookErrorInput,
  type UnderstaffedShiftInput,
} from './notifications.coordinator.js';

export type {
  CreateCoordinatorNotificationInput,
  PreEventReminderInput,
  SyncWebhookErrorInput,
  UnderstaffedShiftInput,
};

const listNotificationsSchema = z.object({
  limit: z.number().int().min(1).max(100).optional(),
  unreadOnly: z.boolean().optional(),
  sinceDays: z.number().int().min(1).max(365).optional(),
});

const notificationIdSchema = z.object({
  notificationId: z.number().int().positive('notificationId must be a positive integer.'),
});

function requireAuthenticated(currentUser: AuthUser | null | undefined): AuthUser {
  if (!currentUser) {
    throw unauthenticated('Unauthorized');
  }
  return currentUser;
}

function inferCategory(
  type: NotificationType | null,
  coordinatorId: number | null,
): GqlNotificationCategory {
  if (coordinatorId === null || type === null) {
    return 'SYSTEM' as GqlNotificationCategory;
  }

  switch (type) {
    case 'BEFORE_EVENT':
      return 'EVENT' as GqlNotificationCategory;
    case 'THANK_YOU':
      return 'COMMUNICATION' as GqlNotificationCategory;
    default:
      return 'COMMUNICATION' as GqlNotificationCategory;
  }
}

export function createNotificationsService(prisma: PrismaClient) {
  const coordinatorHelpers = createCoordinatorNotificationHelpers(prisma);

  return {
    ...coordinatorHelpers,

    async listMyNotifications(
      rawArgs: { limit?: number | null; unreadOnly?: boolean | null; sinceDays?: number | null },
      currentUser: AuthUser | null | undefined,
    ) {
      const user = requireAuthenticated(currentUser);
      const args = parseInput(
        listNotificationsSchema,
        {
          limit: rawArgs.limit ?? undefined,
          unreadOnly: rawArgs.unreadOnly ?? undefined,
          sinceDays: rawArgs.sinceDays ?? undefined,
        },
        'Invalid notifications filter input.',
      );

      const sinceDate =
        args.sinceDays !== undefined
          ? new Date(Date.now() - args.sinceDays * 24 * 60 * 60 * 1000)
          : undefined;

      const rows = await prisma.notificationRecipient.findMany({
        where: {
          recipientId: user.userId,
          ...(args.unreadOnly ? { readAt: null } : {}),
          ...(sinceDate
            ? {
                notification: {
                  createdAt: { gte: sinceDate },
                },
              }
            : {}),
        },
        orderBy: {
          notification: { createdAt: 'desc' },
        },
        ...(args.limit !== undefined ? { take: args.limit } : {}),
        include: {
          notification: {
            select: {
              id: true,
              eventId: true,
              coordinatorId: true,
              subject: true,
              message: true,
              type: true,
              createdAt: true,
            },
          },
        },
      });

      return rows.map((row) => ({
        id: row.notification.id,
        notificationId: row.notification.id,
        eventId: row.notification.eventId,
        coordinatorId: row.notification.coordinatorId,
        type: row.notification.type,
        category: inferCategory(row.notification.type, row.notification.coordinatorId),
        subject: row.notification.subject,
        message: row.notification.message,
        createdAt: row.notification.createdAt.toISOString(),
        readAt: row.readAt ? row.readAt.toISOString() : null,
        isRead: row.readAt !== null,
      }));
    },

    async getUnreadCount(currentUser: AuthUser | null | undefined): Promise<number> {
      const user = requireAuthenticated(currentUser);
      return prisma.notificationRecipient.count({
        where: {
          recipientId: user.userId,
          readAt: null,
        },
      });
    },

    async markAsRead(
      rawArgs: { notificationId: number },
      currentUser: AuthUser | null | undefined,
    ) {
      const user = requireAuthenticated(currentUser);
      const { notificationId } = parseInput(
        notificationIdSchema,
        rawArgs,
        'Invalid notificationId.',
      );

      const existing = await prisma.notificationRecipient.findUnique({
        where: {
          notificationId_recipientId: {
            notificationId,
            recipientId: user.userId,
          },
        },
        include: {
          notification: {
            select: {
              id: true,
              eventId: true,
              coordinatorId: true,
              subject: true,
              message: true,
              type: true,
              createdAt: true,
            },
          },
        },
      });

      if (!existing) {
        throw notFound('Notification not found.');
      }

      if (existing.recipientId !== user.userId) {
        throw forbidden('You do not have permission to update this notification.');
      }

      const readAt = existing.readAt ?? new Date();
      if (!existing.readAt) {
        await prisma.notificationRecipient.update({
          where: {
            notificationId_recipientId: {
              notificationId,
              recipientId: user.userId,
            },
          },
          data: { readAt },
        });
      }

      return {
        id: existing.notification.id,
        notificationId: existing.notification.id,
        eventId: existing.notification.eventId,
        coordinatorId: existing.notification.coordinatorId,
        type: existing.notification.type,
        category: inferCategory(existing.notification.type, existing.notification.coordinatorId),
        subject: existing.notification.subject,
        message: existing.notification.message,
        createdAt: existing.notification.createdAt.toISOString(),
        readAt: readAt.toISOString(),
        isRead: true,
      };
    },

    async markAllAsRead(currentUser: AuthUser | null | undefined): Promise<number> {
      const user = requireAuthenticated(currentUser);
      const result = await prisma.notificationRecipient.updateMany({
        where: {
          recipientId: user.userId,
          readAt: null,
        },
        data: {
          readAt: new Date(),
        },
      });
      return result.count;
    },
  };
}
