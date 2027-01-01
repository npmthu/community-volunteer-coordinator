import { useMemo, useState } from 'react';
import { Badge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/button';
import { UserAvatar } from '@/shared/components/UserAvatar';
import { HeroBanner } from '@/shared/components/HeroBanner';
import { DropdownFilter, FilterReset, SearchFilter } from '@/shared/components/filter';
import type { FilterOption } from '@/shared/components/filter';
import type { AppNotification, NotificationCategory } from '@/features/notifications/types';

interface NotificationsPageProps {
  items?: AppNotification[];
  loading?: boolean;
  onMarkAsRead?: (id: string | number) => void;
  onMarkAllAsRead?: () => void;
  onNavigate?: (url: string) => void;
}

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

const CATEGORY_OPTIONS: FilterOption[] = [
  { value: 'ALL', label: 'All categories' },
  { value: 'EVENTS', label: 'Events' },
  { value: 'SHIFTS', label: 'Shifts' },
  { value: 'ATTENDANCE', label: 'Attendance' },
  { value: 'COMMUNICATIONS', label: 'Communications' },
  { value: 'SYSTEM', label: 'System' },
];

const STATUS_OPTIONS: FilterOption[] = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'UNREAD', label: 'Unread only' },
];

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
  const hasActiveFilter = search.trim() !== '' || category !== 'ALL' || readFilter !== 'ALL';
  const handleResetFilters = () => {
    setSearch('');
    setCategory('ALL');
    setReadFilter('ALL');
  };

  return (
    <div className="min-h-screen bg-[#F2F6F0]">
      <HeroBanner title="NOTIFICATIONS" subtitle="Showing notifications from the last 30 days" />

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="mb-4 flex items-center justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!hasUnread || !onMarkAllAsRead}
            onClick={() => onMarkAllAsRead?.()}
            className="border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
          >
            Mark all as read
          </Button>
        </div>
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <SearchFilter
            value={search}
            onChange={setSearch}
            placeholder="Search notifications..."
            ariaLabel="Search notifications"
            className="min-w-[220px] flex-[1.45]"
          />

          <DropdownFilter
            label="Category"
            placeholder="All categories"
            value={category}
            onChange={(value) => setCategory(value as NotificationCategory | 'ALL')}
            options={CATEGORY_OPTIONS}
          />

          <DropdownFilter
            label="Status"
            placeholder="All statuses"
            value={readFilter}
            onChange={(value) => setReadFilter(value as 'ALL' | 'UNREAD')}
            options={STATUS_OPTIONS}
          />

          {hasActiveFilter && <FilterReset onClick={handleResetFilters} label="Reset" />}
        </div>

        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white shadow-sm">
          {loading && items.length === 0 && (
            <p className="p-8 text-center text-sm text-slate-500">Loading notifications...</p>
          )}

          {!loading && filteredItems.length === 0 && (
            <p className="p-10 text-center text-sm text-slate-500">
              No notifications in the last 30 days match your filters.
            </p>
          )}

          {filteredItems.map((item) => {
            const isUnread = item.readAt === null;
            return (
              <div
                key={String(item.id)}
                className={`flex items-start justify-between gap-4 p-4 transition sm:px-6 ${
                  isUnread ? 'bg-[#EBF2E7]/60' : 'bg-white hover:bg-slate-50'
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
      </main>
    </div>
  );
}
