import { useNavigate } from 'react-router-dom';
import { NotificationsPage } from '@/pages/NotificationsPage';
import { navigateToUrl } from '@/app/router';
import { useNotifications } from './useNotifications';
import { notificationsDataSource } from './notifications.dataSource';

export function NotificationsPageRoute() {
  const navigate = useNavigate();
  const { items, loading, markAsRead, markAllAsRead } = useNotifications({
    dataSource: notificationsDataSource,
    enabled: true,
  });

  return (
    <NotificationsPage
      items={items}
      loading={loading}
      onMarkAsRead={(id) => void markAsRead(id)}
      onMarkAllAsRead={() => void markAllAsRead()}
      onNavigate={(url) => navigateToUrl(url, navigate)}
    />
  );
}
