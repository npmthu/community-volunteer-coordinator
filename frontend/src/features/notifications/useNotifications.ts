import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AppNotification, NotificationsDataSource, NotificationToastItem } from './types';
import { MAX_POPOVER_ITEMS } from '../../constants/notifications';
const MAX_TOASTS = 3;

export interface UseNotificationsOptions {
  dataSource?: NotificationsDataSource;
  pollIntervalMs?: number;
  enabled?: boolean;
}

export function useNotifications(options: UseNotificationsOptions = {}) {
  const { dataSource, pollIntervalMs, enabled = true } = options;

  const [items, setItems] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [toasts, setToasts] = useState<NotificationToastItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const seenIdsRef = useRef<Set<string | number>>(new Set());
  const initializedRef = useRef<boolean>(false);

  const refreshRecent = useCallback(async () => {
    if (!enabled || !dataSource) return;

    setLoading(true);
    setError(null);

    try {
      const result = await dataSource.fetchRecent(MAX_POPOVER_ITEMS);
      const sorted = [...result.items].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );

      if (initializedRef.current) {
        const incoming = sorted.filter(
          (item) => item.readAt === null && !seenIdsRef.current.has(item.id),
        );
        if (incoming.length > 0) {
          setToasts((prev) => {
            const nextToasts = incoming.map((notification) => ({
              toastId: `${notification.id}-${notification.createdAt}`,
              notification,
            }));
            return [...nextToasts, ...prev].slice(0, MAX_TOASTS);
          });
        }
      }

      sorted.forEach((item) => seenIdsRef.current.add(item.id));
      initializedRef.current = true;

      setItems(sorted);
      setUnreadCount(Math.max(0, result.unreadCount));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, [dataSource, enabled]);

  const ingestRealtimeNotification = useCallback((notification: AppNotification) => {
    seenIdsRef.current.add(notification.id);

    setItems((prev) => {
      const deduped = prev.filter((item) => item.id !== notification.id);
      return [notification, ...deduped].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
    });

    if (notification.readAt === null) {
      setUnreadCount((prev) => prev + 1);
      setToasts((prev) =>
        [
          {
            toastId: `${notification.id}-${Date.now()}`,
            notification,
          },
          ...prev,
        ].slice(0, MAX_TOASTS),
      );
    }
  }, []);

  const dismissToast = useCallback((toastId: string) => {
    setToasts((prev) => prev.filter((t) => t.toastId !== toastId));
  }, []);

  const markAsRead = useCallback(
    async (id: string | number) => {
      const target = items.find((item) => item.id === id);
      if (!target || target.readAt !== null) return;

      const nowIso = new Date().toISOString();
      const prevItems = items;
      const prevUnread = unreadCount;

      setItems((curr) => curr.map((item) => (item.id === id ? { ...item, readAt: nowIso } : item)));
      setUnreadCount((curr) => Math.max(0, curr - 1));

      if (!dataSource) return;

      try {
        await dataSource.markAsRead(id);
      } catch (err) {
        setItems(prevItems);
        setUnreadCount(prevUnread);
        setError(err instanceof Error ? err.message : 'Failed to mark as read');
      }
    },
    [dataSource, items, unreadCount],
  );

  const markAllAsRead = useCallback(async () => {
    if (unreadCount === 0) return;

    const nowIso = new Date().toISOString();
    const prevItems = items;
    const prevUnread = unreadCount;

    setItems((curr) =>
      curr.map((item) => (item.readAt === null ? { ...item, readAt: nowIso } : item)),
    );
    setUnreadCount(0);

    if (!dataSource) return;

    try {
      await dataSource.markAllAsRead();
    } catch (err) {
      setItems(prevItems);
      setUnreadCount(prevUnread);
      setError(err instanceof Error ? err.message : 'Failed to mark all as read');
    }
  }, [dataSource, items, unreadCount]);

  useEffect(() => {
    if (!enabled || !dataSource) return;
    void refreshRecent();
  }, [dataSource, enabled, refreshRecent]);

  useEffect(() => {
    if (!enabled || !dataSource || !pollIntervalMs || pollIntervalMs <= 0) return;

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshRecent();
      }
    }, pollIntervalMs);

    return () => window.clearInterval(intervalId);
  }, [dataSource, enabled, pollIntervalMs, refreshRecent]);

  const recentItems = useMemo(() => items.slice(0, MAX_POPOVER_ITEMS), [items]);

  return {
    items,
    recentItems,
    unreadCount,
    toasts,
    loading,
    error,
    refreshRecent,
    ingestRealtimeNotification,
    dismissToast,
    markAsRead,
    markAllAsRead,
  };
}
