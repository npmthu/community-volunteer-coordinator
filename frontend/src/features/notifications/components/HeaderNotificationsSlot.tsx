import { useState } from 'react';
import type { NotificationsDataSource } from '../types';
import { useNotifications } from '../useNotifications';
import { NotificationBell } from './NotificationBell';
import { NotificationPopover } from './NotificationPopover';
import { NotificationToastStack } from './NotificationToastStack';

export interface HeaderNotificationsSlotProps {
  dataSource?: NotificationsDataSource;
  enabled?: boolean;
  pollIntervalMs?: number;
  onNavigate: (url: string) => void;
  onSeeAll: () => void;
}

export function HeaderNotificationsSlot({
  dataSource,
  enabled = true,
  pollIntervalMs,
  onNavigate,
  onSeeAll,
}: HeaderNotificationsSlotProps) {
  const [isOpen, setIsOpen] = useState(false);

  const {
    recentItems,
    unreadCount,
    toasts,
    loading,
    error,
    dismissToast,
    markAsRead,
    markAllAsRead,
  } = useNotifications({
    dataSource,
    enabled,
    pollIntervalMs,
  });

  const closePopover = () => setIsOpen(false);

  return (
    <>
      <NotificationBell
        unreadCount={unreadCount}
        isOpen={isOpen}
        onToggle={() => setIsOpen((prev) => !prev)}
        onClose={closePopover}
        popoverContent={
          <NotificationPopover
            items={recentItems}
            unreadCount={unreadCount}
            loading={loading}
            error={error}
            onMarkAsRead={(id) => void markAsRead(id)}
            onMarkAllAsRead={() => void markAllAsRead()}
            onNavigate={onNavigate}
            onSeeAll={onSeeAll}
            onClose={closePopover}
          />
        }
      />

      <NotificationToastStack
        toasts={toasts}
        onDismiss={dismissToast}
        onMarkAsRead={(id) => void markAsRead(id)}
        onNavigate={onNavigate}
      />
    </>
  );
}
