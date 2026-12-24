export type NotificationCategory = 'EVENT' | 'SHIFT' | 'ATTENDANCE' | 'COMMUNICATION' | 'SYSTEM';

export type NotificationFilterTab = 'ALL' | 'UNREAD';

export interface AppNotification {
  id: number | string;
  category: NotificationCategory;
  title: string;
  body: string;
  createdAt: string;
  readAt: string | null;
  targetUrl?: string | null;
  actorName?: string | null;
  actorAvatarUrl?: string | null;
}

export interface NotificationToastItem {
  toastId: string;
  notification: AppNotification;
}

export interface NotificationsDataSource {
  fetchRecent: (limit: number) => Promise<{
    items: AppNotification[];
    unreadCount: number;
  }>;
  markAsRead: (id: number | string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
}
