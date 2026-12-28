import type { GraphQLContext } from '../context.js';
import type { NotificationType as GqlNotificationType } from '../../generated/resolver-types.js';
import { createNotificationsService } from '../../modules/notifications/notifications.service.js';

function mapInAppNotificationToGql<T extends { type: string | null }>(item: T) {
  return {
    ...item,
    type: item.type ? (item.type as GqlNotificationType) : null,
  };
}

export const notificationsResolver = {
  Query: {
    myNotifications: async (
      _parent: unknown,
      args: {
        limit?: number | null;
        unreadOnly?: boolean | null;
        sinceDays?: number | null;
      },
      { prisma, currentUser }: GraphQLContext,
    ) => {
      const items = await createNotificationsService(prisma).listMyNotifications(
        {
          limit: args.limit,
          unreadOnly: args.unreadOnly,
          sinceDays: args.sinceDays,
        },
        currentUser,
      );
      return items.map(mapInAppNotificationToGql);
    },

    unreadNotificationsCount: (
      _parent: unknown,
      _args: unknown,
      { prisma, currentUser }: GraphQLContext,
    ) => createNotificationsService(prisma).getUnreadCount(currentUser),
  },

  Mutation: {
    markNotificationRead: async (
      _parent: unknown,
      args: { notificationId: number },
      { prisma, currentUser }: GraphQLContext,
    ) => {
      const item = await createNotificationsService(prisma).markAsRead(
        { notificationId: args.notificationId },
        currentUser,
      );
      return mapInAppNotificationToGql(item);
    },

    markAllNotificationsRead: (
      _parent: unknown,
      _args: unknown,
      { prisma, currentUser }: GraphQLContext,
    ) => createNotificationsService(prisma).markAllAsRead(currentUser),
  },
};
