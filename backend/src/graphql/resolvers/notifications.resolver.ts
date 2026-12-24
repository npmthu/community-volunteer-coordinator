import type {
  NotificationType as GqlNotificationType,
  Resolvers,
} from '../../generated/resolver-types.js';
import { createNotificationsService } from '../../modules/notifications/notifications.service.js';

function mapInAppNotificationToGql<T extends { type: string | null }>(item: T) {
  return {
    ...item,
    type: item.type ? (item.type as GqlNotificationType) : null,
  };
}

export const notificationsResolver: Resolvers = {
  Query: {
    myNotifications: async (_parent, args, { prisma, currentUser }) => {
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

    unreadNotificationsCount: (_parent, _args, { prisma, currentUser }) =>
      createNotificationsService(prisma).getUnreadCount(currentUser),
  },

  Mutation: {
    markNotificationRead: async (_parent, args, { prisma, currentUser }) => {
      const item = await createNotificationsService(prisma).markAsRead(
        { notificationId: args.notificationId },
        currentUser,
      );
      return mapInAppNotificationToGql(item);
    },

    markAllNotificationsRead: (_parent, _args, { prisma, currentUser }) =>
      createNotificationsService(prisma).markAllAsRead(currentUser),
  },
};
