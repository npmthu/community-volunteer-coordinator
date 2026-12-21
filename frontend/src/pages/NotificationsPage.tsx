import { useMemo, useState } from 'react';
import { Badge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { UserAvatar } from '@/shared/components/UserAvatar';
import type { AppNotification, NotificationCategory } from '@/features/notifications/types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/Select';
import { Input } from '@/shared/components/Input';

interface NotificationsPageProps {
  items?: AppNotification[];
  loading?: boolean;
  onMarkAsRead?: (id: string | number) => void;
  onMarkAllAsRead?: () => void;
  onNavigate?: (url: string) => void;
}

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export function NotificationsPage({
  items = [],
  loading = false,
  onMarkAsRead,
  onMarkAllAsRead,
  onNavigate,
}: NotificationsPageProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<NotificationCategory | 'ALL'>('ALL');
  const [readFilter, setReadFilter] = useState<'ALL' | 'UNREAD'>('ALL');

  const last30DaysItems = useMemo(() => {
    const cutoff = Date.now() - THIRTY_DAYS_MS;
    return items
      .filter((item) => new Date(item.createdAt).getTime() >= cutoff)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [items]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return last30DaysItems.filter((item) => {
      if (category !== 'ALL' && item.category !== category) return false;
      if (readFilter === 'UNREAD' && item.readAt !== null) return false;
      if (!query) return true;
      return item.title.toLowerCase().includes(query) || item.body.toLowerCase().includes(query);
    });
  }, [last30DaysItems, category, readFilter, search]);

  const hasUnread = last30DaysItems.some((item) => item.readAt === null);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Notifications</h1>
          <p className="text-sm text-slate-500">Showing notifications from the last 30 days.</p>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={!hasUnread || !onMarkAllAsRead}
          onClick={() => onMarkAllAsRead?.()}
        >
          Mark all as read
        </Button>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search notifications..."
        />
        <Select
          value={category}
          onValueChange={(value) => setCategory(value as NotificationCategory | 'ALL')}
        >
          <SelectTrigger>
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All categories</SelectItem>
            <SelectItem value="EVENTS">Events</SelectItem>
            <SelectItem value="SHIFTS">Shifts</SelectItem>
            <SelectItem value="ATTENDANCE">Attendance</SelectItem>
            <SelectItem value="COMMUNICATIONS">Communications</SelectItem>
            <SelectItem value="SYSTEM">System</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={readFilter}
          onValueChange={(value) => setReadFilter(value as 'ALL' | 'UNREAD')}
        >
          <SelectTrigger>
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All statuses</SelectItem>
            <SelectItem value="UNREAD">Unread only</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
        {loading && items.length === 0 && (
          <p className="p-6 text-center text-sm text-slate-500">Loading notifications...</p>
        )}

        {!loading && filteredItems.length === 0 && (
          <p className="p-8 text-center text-sm text-slate-500">
            No notifications in the last 30 days match your filters.
          </p>
        )}

        {filteredItems.map((item) => {
          const isUnread = item.readAt === null;
          return (
            <div
              key={String(item.id)}
              className={`flex items-start justify-between gap-4 p-4 ${
                isUnread ? 'bg-blue-50/40' : 'bg-white'
              }`}
            >
              <div className="flex min-w-0 items-start gap-3">
                <UserAvatar
                  name={item.actorName ?? item.category}
                  avatarUrl={item.actorAvatarUrl}
                  size="sm"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">{item.title}</span>
                    <Badge>{item.category}</Badge>
                    {isUnread && <Badge>Unread</Badge>}
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{item.body}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {new Date(item.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {isUnread && onMarkAsRead && (
                  <Button type="button" variant="ghost" onClick={() => onMarkAsRead(item.id)}>
                    Mark read
                  </Button>
                )}
                {item.targetUrl && onNavigate && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      if (isUnread) onMarkAsRead?.(item.id);
                      onNavigate(item.targetUrl!);
                    }}
                  >
                    Open
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
