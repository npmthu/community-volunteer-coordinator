import { gql } from '@apollo/client';
import { apolloClient } from '@/lib/apollo-client';
import type { AppNotification, NotificationCategory, NotificationsDataSource } from './types';

interface GqlInAppNotification {
  id: number;
  notificationId: number;
  eventId: number;
  category: NotificationCategory;
  subject: string;
  message: string;
  createdAt: string;
  readAt: string | null;
}

const MY_NOTIFICATIONS_QUERY = gql`
  query MyNotifications($limit: Int) {
    myNotifications(limit: $limit) {
      id
      notificationId
      eventId
      category
      subject
      message
      createdAt
      readAt
    }
    unreadNotificationsCount
  }
`;

const MARK_NOTIFICATION_READ_MUTATION = gql`
  mutation MarkNotificationRead($notificationId: Int!) {
    markNotificationRead(notificationId: $notificationId) {
      id
      notificationId
      readAt
      isRead
    }
  }
`;

const MARK_ALL_NOTIFICATIONS_READ_MUTATION = gql`
  mutation MarkAllNotificationsRead {
    markAllNotificationsRead
  }
`;

function mapToAppNotification(item: GqlInAppNotification): AppNotification {
  return {
    id: item.notificationId ?? item.id,
    category: item.category,
    title: item.subject,
    body: item.message,
    createdAt: item.createdAt,
    readAt: item.readAt ?? null,
    targetUrl: `/coordinator/events/${item.eventId}`,
  };
}

export const notificationsDataSource: NotificationsDataSource = {
  async fetchRecent(limit: number) {
    const { data } = await apolloClient.query<{
      myNotifications: GqlInAppNotification[];
      unreadNotificationsCount: number;
    }>({
      query: MY_NOTIFICATIONS_QUERY,
      variables: { limit },
      fetchPolicy: 'network-only',
    });

    return {
      items: (data?.myNotifications ?? []).map(mapToAppNotification),
      unreadCount: data?.unreadNotificationsCount ?? 0,
    };
  },

  async markAsRead(id: number | string) {
    await apolloClient.mutate({
      mutation: MARK_NOTIFICATION_READ_MUTATION,
      variables: { notificationId: Number(id) },
    });
  },

  async markAllAsRead() {
    await apolloClient.mutate({
      mutation: MARK_ALL_NOTIFICATIONS_READ_MUTATION,
    });
  },
};
