import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import {
  type ScheduleState,
  useDeleteScheduleMutation,
  useGetScheduleFormOptionsQuery,
  useGetSchedulesQuery,
} from '@/generated/graphql';
import { Button, ActionButton } from '@/shared/components/button';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { Input } from '@/shared/components/Input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/Select';
import {
  ScheduleFormDialog,
  type ExistingScheduleSlot,
  type ScheduleDialogState,
  type VolunteerOption,
} from '../../features/schedules/components/ScheduleFormDialog';
import {
  ScheduleTable,
  type ScheduleListItem,
} from '../../features/schedules/components/ScheduleTable';
import { getScheduleErrorMessage } from '../../features/schedules/utils/scheduleErrors';
import { HeroBanner } from '@/shared/components/HeroBanner';
type ScheduleTab = 'ALL' | ScheduleState | 'CONFLICTS';

const PAGE_SIZE = 10;

function normalizeDateKey(raw?: string | null): string {
  if (!raw) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
    return raw.slice(0, 10);
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return '';
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const d = String(parsed.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(raw?: string | null): string {
  const key = normalizeDateKey(raw);
  if (!key) return '';
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function parseMinutes(raw?: string | null): number | null {
  if (!raw) return null;
  const timeMatch = raw.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (timeMatch) {
    return Number(timeMatch[1]) * 60 + Number(timeMatch[2]) + Number(timeMatch[3] ?? 0) / 60;
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.getHours() * 60 + parsed.getMinutes() + parsed.getSeconds() / 60;
}

function formatTimeRange(startTime?: string | null, endTime?: string | null): string {
  if (!startTime || !endTime) return '';
  const startLabel = /^\d{1,2}:\d{2}/.test(startTime)
    ? startTime.slice(0, 5)
    : new Date(startTime).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const endLabel = /^\d{1,2}:\d{2}/.test(endTime)
    ? endTime.slice(0, 5)
    : new Date(endTime).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return `${startLabel} – ${endLabel}`;
}

function getPaginationItems(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }

  // Đầu danh sách: [1, 2, 3, 4, 5, '...', total] -> luôn 7 phần tử
  if (current <= 4) {
    return [1, 2, 3, 4, 5, 'ellipsis', total];
  }

  // Cuối danh sách: [1, '...', total-4, total-3, total-2, total-1, total] -> luôn 7 phần tử
  if (current >= total - 3) {
    return [1, 'ellipsis', total - 4, total - 3, total - 2, total - 1, total];
  }

  // Ở giữa: [1, '...', current-1, current, current+1, '...', total] -> luôn 7 phần tử
  return [1, 'ellipsis', current - 1, current, current + 1, 'ellipsis', total];
}

interface DeleteScheduleTarget {
  volunteerId: number;
  volunteerName: string;
  shiftId: number;
  shiftName: string;
}

export function SchedulesPage() {
  const [activeTab, setActiveTab] = useState<ScheduleTab>('ALL');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [selectedEventId, setSelectedEventId] = useState<string>('ALL');
  const [filterDate, setFilterDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [formDialog, setFormDialog] = useState<ScheduleDialogState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteScheduleTarget | null>(null);
  const [pageError, setPageError] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  const { data, loading, error, refetch } = useGetSchedulesQuery({
    fetchPolicy: 'cache-and-network',
  });

  const { data: optionsData } = useGetScheduleFormOptionsQuery({
    fetchPolicy: 'cache-and-network',
  });

  const [deleteSchedule, { loading: deleting }] = useDeleteScheduleMutation();

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(''), 3000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const schedules = useMemo(() => data?.schedules ?? [], [data]);

  const eventTitleMap = useMemo(() => {
    const map = new Map<number, string>();
    if (optionsData?.events) {
      for (const ev of optionsData.events) {
        map.set(ev.id, ev.title);
      }
    }
    return map;
  }, [optionsData]);

  // Dùng cho dropdown Filter (giữ tất cả event để xem lịch sử)
  const eventOptions = useMemo<Array<[number, string]>>(() => {
    if (optionsData?.events) {
      return optionsData.events.map((ev) => [ev.id, ev.title]);
    }
    const map = new Map<number, string>();
    for (const item of schedules) {
      const eventId = item.shift?.eventId;
      if (eventId != null && !map.has(eventId)) {
        map.set(eventId, `Event #${eventId}`);
      }
    }
    return Array.from(map.entries());
  }, [optionsData, schedules]);

  // Dùng cho modal + Assign (chỉ hiện các event UPCOMING hoặc IN_PROGRESS)
  const assignableEventOptions = useMemo<Array<[number, string]>>(() => {
    if (optionsData?.events) {
      return optionsData.events
        .filter((ev) => ev.status === 'UPCOMING' || ev.status === 'IN_PROGRESS')
        .map((ev) => [ev.id, ev.title]);
    }
    return eventOptions;
  }, [optionsData, eventOptions]);

  const volunteerOptions = useMemo<VolunteerOption[]>(() => {
    const skillsById = new Map<number, Array<{ id: number; name: string }>>();
    if (optionsData?.allVolunteers?.items) {
      for (const v of optionsData.allVolunteers.items) {
        skillsById.set(v.id, v.skills ?? []);
      }
    }

    if (optionsData?.volunteers?.items) {
      return optionsData.volunteers.items.map((v) => ({
        id: v.id,
        fullName: v.fullName,
        email: v.email,
        skills: skillsById.get(v.id) ?? [],
      }));
    }

    if (optionsData?.allVolunteers?.items) {
      return optionsData.allVolunteers.items.map((v) => ({
        id: v.id,
        fullName: v.fullName,
        skills: v.skills ?? [],
      }));
    }

    const map = new Map<number, VolunteerOption>();
    for (const s of schedules) {
      if (!map.has(s.volunteerId)) {
        map.set(s.volunteerId, {
          id: s.volunteerId,
          fullName: s.volunteer?.fullName ?? `Volunteer #${s.volunteerId}`,
          email: s.volunteer?.email ?? undefined,
          skills: skillsById.get(s.volunteerId) ?? [],
        });
      }
    }
    return Array.from(map.values());
  }, [optionsData, schedules]);

  const existingScheduleSlots = useMemo<ExistingScheduleSlot[]>(
    () =>
      schedules
        .filter((s) => s.state === 'ASSIGNED')
        .map((s) => ({
          volunteerId: s.volunteerId,
          shiftId: s.shiftId,
          shiftName: s.shift?.shiftName ?? `Shift #${s.shiftId}`,
          shiftDate: normalizeDateKey(s.shift?.shiftDate),
          startTime: s.shift?.startTime ?? '',
          endTime: s.shift?.endTime ?? '',
        })),
    [schedules],
  );

  // Phát hiện trùng giờ (startA < endB && startB < endA)
  const conflictMap = useMemo(() => {
    const result = new Map<string, string[]>();

    for (let i = 0; i < existingScheduleSlots.length; i++) {
      const a = existingScheduleSlots[i];
      const dateA = a.shiftDate;
      const startA = parseMinutes(a.startTime);
      const endA = parseMinutes(a.endTime);
      if (!dateA || startA === null || endA === null) continue;

      for (let j = i + 1; j < existingScheduleSlots.length; j++) {
        const b = existingScheduleSlots[j];
        if (a.volunteerId !== b.volunteerId) continue;

        const dateB = b.shiftDate;
        if (dateA !== dateB) continue;

        const startB = parseMinutes(b.startTime);
        const endB = parseMinutes(b.endTime);
        if (startB === null || endB === null) continue;

        if (startA < endB && startB < endA) {
          const keyA = `${a.volunteerId}__${a.shiftId}`;
          const keyB = `${b.volunteerId}__${b.shiftId}`;
          const nameA = a.shiftName;
          const nameB = b.shiftName;

          result.set(keyA, [...(result.get(keyA) ?? []), nameB]);
          result.set(keyB, [...(result.get(keyB) ?? []), nameA]);
        }
      }
    }

    return result;
  }, [existingScheduleSlots]);

  // Danh sách đã lọc theo search, event, date và sắp xếp mới nhất lên đầu
  const baseFilteredItems = useMemo<ScheduleListItem[]>(() => {
    const keyword = searchKeyword.trim().toLowerCase();

    return [...schedules]
      .sort((a, b) => {
        const timeA = new Date(a.createdAt ?? a.updatedAt ?? 0).getTime();
        const timeB = new Date(b.createdAt ?? b.updatedAt ?? 0).getTime();
        return timeB - timeA;
      })
      .filter((s) => {
        const vName = (s.volunteer?.fullName ?? '').toLowerCase();
        const vEmail = (s.volunteer?.email ?? '').toLowerCase();
        const shiftName = (s.shift?.shiftName ?? '').toLowerCase();
        const eventId = s.shift?.eventId ?? 0;
        const eventTitle = (eventTitleMap.get(eventId) ?? '').toLowerCase();

        const matchesKeyword =
          !keyword ||
          vName.includes(keyword) ||
          vEmail.includes(keyword) ||
          shiftName.includes(keyword) ||
          eventTitle.includes(keyword);
        if (!matchesKeyword) return false;

        if (selectedEventId !== 'ALL' && String(eventId) !== selectedEventId) {
          return false;
        }

        if (filterDate) {
          const dateKey = normalizeDateKey(s.shift?.shiftDate);
          if (dateKey !== filterDate) return false;
        }

        return true;
      })
      .map((s) => {
        const eventId = s.shift?.eventId ?? 0;
        const conflictWith = conflictMap.get(`${s.volunteerId}__${s.shiftId}`);

        return {
          volunteerId: s.volunteerId,
          volunteerName: s.volunteer?.fullName ?? `Volunteer #${s.volunteerId}`,
          volunteerEmail: s.volunteer?.email ?? '',
          shiftId: s.shiftId,
          eventId,
          eventTitle: eventTitleMap.get(eventId) ?? `Event #${eventId}`,
          shiftName: s.shift?.shiftName ?? `Shift #${s.shiftId}`,
          shiftDateLabel: formatDisplayDate(s.shift?.shiftDate),
          timeRange: formatTimeRange(s.shift?.startTime, s.shift?.endTime),
          state: s.state,
          notes: s.notes,
          isConflict: Boolean(conflictWith && conflictWith.length > 0),
          conflictWith,
        };
      });
  }, [schedules, searchKeyword, selectedEventId, filterDate, eventTitleMap, conflictMap]);

  const tabCounts = useMemo(
    () => ({
      ALL: baseFilteredItems.length,
      ASSIGNED: baseFilteredItems.filter((i) => i.state === 'ASSIGNED').length,
      WAITLISTED: baseFilteredItems.filter((i) => i.state === 'WAITLISTED').length,
      INACTIVE: baseFilteredItems.filter((i) => i.state === 'INACTIVE').length,
      CONFLICTS: baseFilteredItems.filter((i) => i.isConflict).length,
    }),
    [baseFilteredItems],
  );

  const visibleItems = useMemo(() => {
    switch (activeTab) {
      case 'ASSIGNED':
      case 'WAITLISTED':
      case 'INACTIVE':
        return baseFilteredItems.filter((i) => i.state === activeTab);
      case 'CONFLICTS':
        return baseFilteredItems.filter((i) => i.isConflict);
      default:
        return baseFilteredItems;
    }
  }, [baseFilteredItems, activeTab]);

  const totalPages = Math.max(1, Math.ceil(visibleItems.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return visibleItems.slice(start, start + PAGE_SIZE);
  }, [visibleItems, safePage]);

  const hasActiveFilters = selectedEventId !== 'ALL' || filterDate.length > 0;

  async function reload() {
    try {
      await refetch();
      setPageError('');
    } catch (reloadError) {
      setPageError(getScheduleErrorMessage(reloadError));
    }
  }

  async function handleSaved(message: string) {
    setFormDialog(null);
    setCurrentPage(1);
    setToastMessage(message);
    await reload();
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setPageError('');

    try {
      await deleteSchedule({
        variables: {
          volunteerId: deleteTarget.volunteerId,
          shiftId: deleteTarget.shiftId,
        },
      });
    } catch (mutationError) {
      setDeleteTarget(null);
      setPageError(getScheduleErrorMessage(mutationError));
      return;
    }

    const removedName = deleteTarget.shiftName;
    setDeleteTarget(null);
    setToastMessage(`Removed "${removedName}".`);
    await reload();
  }

  function clearFilters() {
    setSelectedEventId('ALL');
    setFilterDate('');
    setCurrentPage(1);
  }

  const tabs: Array<{ key: ScheduleTab; label: string; count: number }> = [
    { key: 'ALL', label: 'ALL', count: tabCounts.ALL },
    { key: 'ASSIGNED', label: 'Assigned', count: tabCounts.ASSIGNED },
    { key: 'WAITLISTED', label: 'Waitlisted', count: tabCounts.WAITLISTED },
    { key: 'INACTIVE', label: 'Inactive', count: tabCounts.INACTIVE },
    { key: 'CONFLICTS', label: 'CONFLICTS', count: tabCounts.CONFLICTS },
  ];

  const startIndex = visibleItems.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(safePage * PAGE_SIZE, visibleItems.length);

  return (
    <>
      <section className="min-h-screen bg-[#e5eae6] pb-12">
        <HeroBanner
          title="SCHEDULES"
          subtitle="Assign volunteers and manage event shift schedules"
        />

        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="pt-6 pb-2"></div>

          {/* Status Tabs + Primary CTA (+ Assign) cùng một hàng ngang */}
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-slate-300/80">
            <div className="flex flex-wrap items-center gap-7">
              {tabs.map((tab) => {
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.key);
                      setCurrentPage(1);
                    }}
                    className={`relative cursor-pointer pb-3 text-xs font-bold tracking-wider transition ${
                      isActive ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {tab.label}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] ${
                          tab.key === 'CONFLICTS' && tab.count > 0
                            ? 'bg-orange-100 text-orange-800'
                            : isActive
                              ? 'bg-[#3d523e] text-white'
                              : 'bg-white/80 text-slate-600'
                        }`}
                      >
                        {tab.count}
                      </span>
                    </span>
                    {isActive && (
                      <span className="absolute right-0 bottom-0 left-0 h-0.5 rounded-full bg-slate-900" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="pb-2">
              <ActionButton
                type="button"
                onClick={() =>
                  setFormDialog({
                    mode: 'create',
                    defaultEventId: selectedEventId,
                  })
                }
              >
                + Assign
              </ActionButton>
            </div>
          </div>

          {/* Filter bar — Search + Event + Date */}
          <div className="mb-6 grid gap-3 sm:grid-cols-[1fr_240px_190px]">
            <div className="relative">
              <Input
                type="search"
                aria-label="Search schedules"
                placeholder="Search volunteer, shift, or event..."
                value={searchKeyword}
                onChange={(e) => {
                  setSearchKeyword(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-11 rounded-full border-0 bg-white pr-10 pl-5"
              />
              <Search className="pointer-events-none absolute top-1/2 right-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </div>

            <Select
              value={selectedEventId}
              onValueChange={(val) => {
                setSelectedEventId(val);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger
                aria-label="Filter by event"
                className="h-11 rounded-full border-0 bg-white px-4"
              >
                <SelectValue placeholder="All events" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All events</SelectItem>
                {eventOptions.map(([id, title]) => (
                  <SelectItem key={id} value={String(id)}>
                    {title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Input
              type="date"
              aria-label="Filter by date"
              value={filterDate}
              onChange={(e) => {
                setFilterDate(e.target.value);
                setCurrentPage(1);
              }}
              className="h-11 rounded-full border-0 bg-white px-4 text-slate-700"
            />
          </div>

          {hasActiveFilters && (
            <div className="mb-4 flex justify-end">
              <Button
                type="button"
                variant="link"
                size="sm"
                onClick={clearFilters}
                className="h-auto cursor-pointer px-0 text-xs font-semibold text-slate-700 underline underline-offset-4 hover:text-emerald-800"
              >
                Clear filters
              </Button>
            </div>
          )}

          {/* Toast feedback */}
          {toastMessage && (
            <div className="mb-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
              {toastMessage}
            </div>
          )}

          {/* Query error */}
          {error && (
            <div
              role="alert"
              className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              Failed to load schedules: {getScheduleErrorMessage(error)}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="ml-3 rounded-full border-red-300 bg-white text-red-700 hover:bg-red-50"
                onClick={() => void reload()}
              >
                Retry
              </Button>
            </div>
          )}

          {/* Page error */}
          {pageError && (
            <div
              role="alert"
              className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              <span>{pageError}</span>
              <Button
                variant="link"
                size="sm"
                type="button"
                onClick={() => setPageError('')}
                className="font-semibold"
              >
                Dismiss
              </Button>
            </div>
          )}

          {/* Table */}
          <ScheduleTable
            items={paginatedItems}
            loading={loading}
            hasError={Boolean(error)}
            deleting={deleting}
            onEdit={(schedule) => setFormDialog({ mode: 'edit', schedule })}
            onDelete={(target) => setDeleteTarget(target)}
          />

          {/* Footer pagination */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 text-sm text-slate-600">
            <p>
              Showing <span className="font-semibold text-slate-800">{startIndex}</span> to{' '}
              <span className="font-semibold text-slate-800">{endIndex}</span> of{' '}
              <span className="font-semibold text-slate-800">{visibleItems.length}</span> schedules
            </p>

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                className="h-8 w-8 rounded-full text-slate-700 hover:bg-white disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>

              {getPaginationItems(safePage, totalPages).map((item, idx) =>
                item === 'ellipsis' ? (
                  <span
                    key={`slot-${idx}`}
                    className="grid h-8 w-8 place-items-center text-xs font-medium text-slate-500 select-none"
                  >
                    ...
                  </span>
                ) : (
                  <button
                    key={`slot-${idx}`}
                    type="button"
                    onClick={() => setCurrentPage(item)}
                    aria-current={item === safePage ? 'page' : undefined}
                    className={`grid h-8 w-8 cursor-pointer place-items-center rounded-full text-xs font-semibold tabular-nums ${
                      item === safePage
                        ? 'bg-[#3d523e] text-white'
                        : 'text-slate-700 hover:bg-white'
                    }`}
                  >
                    {item}
                  </button>
                ),
              )}

              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Next page"
                className="h-8 w-8 rounded-full text-slate-700 hover:bg-white disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Create / Edit Schedule dialog */}
      {formDialog && (
        <ScheduleFormDialog
          dialogState={formDialog}
          eventOptions={assignableEventOptions}
          volunteerOptions={volunteerOptions}
          existingSchedules={existingScheduleSlots}
          onClose={() => setFormDialog(null)}
          onSaved={handleSaved}
        />
      )}

      {/* Delete confirmation dialog */}
      <ConfirmDialog
        isOpen={deleteTarget !== null}
        onClose={() => {
          if (!deleting) {
            setDeleteTarget(null);
          }
        }}
        onConfirm={() => void handleDelete()}
        title="Remove Schedule"
        confirmLabel="Remove"
        pendingLabel="Removing..."
        isPending={deleting}
      >
        Are you sure you want to remove &ldquo;{deleteTarget?.shiftName}&rdquo; for{' '}
        {deleteTarget?.volunteerName}? This action cannot be undone.
      </ConfirmDialog>
    </>
  );
}
