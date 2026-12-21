import { useMemo, useState } from 'react';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { UserAvatar } from '../../../shared/components/UserAvatar';
import type { AppNotification, NotificationFilterTab } from '../types';

interface NotificationPopoverProps {
  items: AppNotification[];
  unreadCount: number;
  loading?: boolean;
  error?: string | null;
  onMarkAsRead: (id: string | number) => void;
  onMarkAllAsRead: () => void;
  onNavigate: (url: string) => void;
  onSeeAll: () => void;
  onClose: () => void;
}

export function NotificationPopover({
  items,
  unreadCount,
  loading = false,
  error = null,
  onMarkAsRead,
  onMarkAllAsRead,
  onNavigate,
  onSeeAll,
  onClose,
}: NotificationPopoverProps) {
  const [tab, setTab] = useState<NotificationFilterTab>('ALL');

  const visibleItems = useMemo(() => {
    const capped = items.slice(0, 10);
    if (tab === 'UNREAD') {
      return capped.filter((item) => item.readAt === null);
    }
    return capped;
  }, [items, tab]);

  const handleItemClick = (item: AppNotification) => {
    if (item.readAt === null) {
      onMarkAsRead(item.id);
    }
    onClose();
    if (item.targetUrl) {
      onNavigate(item.targetUrl);
    }
  };

  return (
    <div className="w-80 sm:w-96 rounded-xl border border-slate-200 bg-white shadow-lg">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-slate-900">Notifications</h3>
          {unreadCount > 0 && <Badge>{unreadCount}</Badge>}
        </div>
        <Button
          type="button"
          variant="ghost"
          disabled={unreadCount === 0}
          onClick={onMarkAllAsRead}
          className="text-xs"
        >
          Mark all as read
        </Button>
      </div>

      <div className="flex gap-1 border-b border-slate-100 px-4 py-2">
        <button
          type="button"
          onClick={() => setTab('ALL')}
          className={`rounded-md px-2.5 py-1 text-xs font-medium ${
            tab === 'ALL' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          All
        </button>
        <button
          type="button"
          onClick={() => setTab('UNREAD')}
          className={`rounded-md px-2.5 py-1 text-xs font-medium ${
            tab === 'UNREAD' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Unread
        </button>
      </div>

      <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
        {loading && items.length === 0 && (
          <p className="px-4 py-6 text-center text-sm text-slate-500">Loading notifications...</p>
        )}

        {!loading && error && <p className="px-4 py-6 text-center text-sm text-red-600">{error}</p>}

        {!loading && !error && visibleItems.length === 0 && (
          <p className="px-4 py-8 text-center text-sm text-slate-500">
            {tab === 'UNREAD' ? 'No unread notifications.' : 'No recent notifications.'}
          </p>
        )}

        {visibleItems.map((item) => {
          const isUnread = item.readAt === null;
          return (
            <button
              key={String(item.id)}
              type="button"
              onClick={() => handleItemClick(item)}
              className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-50 ${
                isUnread ? 'bg-blue-50/50' : 'bg-white'
              }`}
            >
              <UserAvatar
                name={item.actorName ?? item.category}
                avatarUrl={item.actorAvatarUrl}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-medium text-slate-900">{item.title}</p>
                  {isUnread && (
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 shrink-0 rounded-full bg-blue-600"
                    />
                  )}
                </div>
                <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">{item.body}</p>
                <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-400">
                  <span>{item.category}</span>
                  <span>•</span>
                  <span>{new Date(item.createdAt).toLocaleString()}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="border-t border-slate-100 px-4 py-2.5 text-center">
        <button
          type="button"
          onClick={() => {
            onClose();
            onSeeAll();
          }}
          className="text-xs font-semibold text-blue-600 hover:underline"
        >
          See all notifications
        </button>
      </div>
    </div>
  );
}
