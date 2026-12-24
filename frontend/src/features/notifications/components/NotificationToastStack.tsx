import { useEffect } from 'react';
import { Badge } from '../../../shared/components/Badge';
import type { NotificationToastItem } from '../types';

interface NotificationToastStackProps {
  toasts: NotificationToastItem[];
  autoDismissMs?: number;
  onDismiss: (toastId: string) => void;
  onMarkAsRead: (id: string | number) => void;
  onNavigate: (url: string) => void;
}

export function NotificationToastStack({
  toasts,
  autoDismissMs = 5000,
  onDismiss,
  onMarkAsRead,
  onNavigate,
}: NotificationToastStackProps) {
  useEffect(() => {
    if (toasts.length === 0 || autoDismissMs <= 0) return;

    const timers = toasts.map((toast) =>
      window.setTimeout(() => {
        onDismiss(toast.toastId);
      }, autoDismissMs),
    );

    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
    };
  }, [toasts, autoDismissMs, onDismiss]);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed right-4 bottom-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2.5"
    >
      {toasts.slice(0, 3).map((toast) => {
        const { notification } = toast;

        const handleOpen = () => {
          if (notification.readAt === null) {
            onMarkAsRead(notification.id);
          }
          onDismiss(toast.toastId);
          if (notification.targetUrl) {
            onNavigate(notification.targetUrl);
          }
        };

        return (
          <div
            key={toast.toastId}
            role="status"
            className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-lg"
          >
            <div className="flex items-start justify-between gap-2">
              <button type="button" onClick={handleOpen} className="min-w-0 flex-1 text-left">
                <div className="flex items-center gap-2">
                  <Badge>{notification.category}</Badge>
                  <span className="truncate text-sm font-semibold text-slate-900">
                    {notification.title}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-slate-600">{notification.body}</p>
              </button>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => onDismiss(toast.toastId)}
                className="rounded px-1.5 py-0.5 text-xs text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
