export type NotificationCategory = 'EVENTS' | 'SHIFTS' | 'ATTENDANCE' | 'COMMUNICATIONS' | 'SYSTEM';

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

export interface NotificationsHistoryParams {
  category?: NotificationCategory | 'ALL';
  unreadOnly?: boolean;
  search?: string;
  fromDate?: string;
  toDate?: string;
}

export interface NotificationsDataSource {
  fetchRecent: (limit: number) => Promise<{
    items: AppNotification[];
    unreadCount: number;
  }>;
  fetchHistory30Days: (params: NotificationsHistoryParams) => Promise<{
    items: AppNotification[];
  }>;
  markAsRead: (id: number | string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
}
