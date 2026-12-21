import { useNavigate } from 'react-router-dom';
import { NotificationsPage } from '@/pages/NotificationsPage';
import { navigateToUrl } from './navigation';
import { useNotifications } from './useNotifications';

export function NotificationsPageRoute() {
  const navigate = useNavigate();
  const { items, loading, markAsRead, markAllAsRead } = useNotifications({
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
