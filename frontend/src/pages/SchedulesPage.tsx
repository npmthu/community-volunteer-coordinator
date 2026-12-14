import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useDeleteScheduleMutation, useGetSchedulesQuery } from '@/generated/graphql';
import { Button } from '@/shared/components/Button';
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
} from '../features/schedules/components/ScheduleFormDialog';
import {
  ScheduleTable,
  type VolunteerScheduleRow,
} from '../features/schedules/components/ScheduleTable';
import { getScheduleErrorMessage } from '../features/schedules/utils/scheduleErrors';

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function toIsoDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function normalizeDateKey(raw?: string | null): string {
  if (!raw) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
    return raw.slice(0, 10);
  }
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? '' : toIsoDateKey(parsed);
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

function calcShiftHours(startTime?: string | null, endTime?: string | null): number {
  const startMin = parseMinutes(startTime);
  const endMin = parseMinutes(endTime);
  if (startMin === null || endMin === null || endMin <= startMin) return 0;
  return Number(((endMin - startMin) / 60).toFixed(1));
}

function formatTimeRange(startTime?: string | null, endTime?: string | null): string {
  if (!startTime || !endTime) return '';
  const startLabel = /^\d{1,2}:\d{2}/.test(startTime)
    ? startTime.slice(0, 5)
    : new Date(startTime).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const endLabel = /^\d{1,2}:\d{2}/.test(endTime)
    ? endTime.slice(0, 5)
    : new Date(endTime).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return `${startLabel}–${endLabel}`;
}

function formatShortDate(date: Date): string {
  return date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  });
}

interface DeleteScheduleTarget {
  volunteerId: number;
  volunteerName: string;
  shiftId: number;
  shiftName: string;
}

export function SchedulesPage() {
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  const [searchVolunteer, setSearchVolunteer] = useState('');
  const [selectedEventId, setSelectedEventId] = useState<string>('ALL');
  const [onlyAssigned, setOnlyAssigned] = useState(false);
  const [onlyConflicts, setOnlyConflicts] = useState(false);

  const [formDialog, setFormDialog] = useState<ScheduleDialogState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteScheduleTarget | null>(null);
  const [pageError, setPageError] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  // Query toàn bộ schedules một lần; filter on/off ở client để không làm lệch tỷ lệ assigned/total và không làm mất dấu conflict
  const { data, loading, error, refetch } = useGetSchedulesQuery({
    fetchPolicy: 'cache-and-network',
  });

  const [deleteSchedule, { loading: deleting }] = useDeleteScheduleMutation();

  const todayKey = useMemo(() => toIsoDateKey(new Date()), []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(''), 3000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, idx) => addDays(anchorDate, idx)),
    [anchorDate],
  );

  const weekDayKeySet = useMemo(
    () => new Set(weekDays.map((day) => toIsoDateKey(day))),
    [weekDays],
  );

  const schedules = useMemo(() => data?.schedules ?? [], [data]);

  const eventOptions = useMemo(() => {
    const map = new Map<number, string>();
    for (const item of schedules) {
      const eventId = item.shift?.eventId;
      if (eventId != null && !map.has(eventId)) {
        map.set(eventId, `Event #${eventId}`);
      }
    }
    return Array.from(map.entries());
  }, [schedules]);

  const volunteerOptions = useMemo<VolunteerOption[]>(() => {
    const map = new Map<number, VolunteerOption>();
    for (const s of schedules) {
      if (!map.has(s.volunteerId)) {
        map.set(s.volunteerId, {
          id: s.volunteerId,
          fullName: s.volunteer?.fullName ?? `Volunteer #${s.volunteerId}`,
          email: s.volunteer?.email ?? undefined,
        });
      }
    }
    return Array.from(map.values());
  }, [schedules]);

  const existingScheduleSlots = useMemo<ExistingScheduleSlot[]>(
    () =>
      schedules.map((s) => ({
        volunteerId: s.volunteerId,
        shiftId: s.shiftId,
        shiftName: s.shift?.shiftName ?? `Shift #${s.shiftId}`,
        shiftDate: normalizeDateKey(s.shift?.shiftDate),
        startTime: s.shift?.startTime ?? '',
        endTime: s.shift?.endTime ?? '',
      })),
    [schedules],
  );

  // Phát hiện trùng giờ thực tế (startA < endB && startB < endA) trên toàn bộ schedules của từng volunteer
  const conflictMap = useMemo(() => {
    const result = new Map<string, string[]>();

    for (let i = 0; i < schedules.length; i++) {
      const a = schedules[i];
      const dateA = normalizeDateKey(a.shift?.shiftDate);
      const startA = parseMinutes(a.shift?.startTime);
      const endA = parseMinutes(a.shift?.endTime);
      if (!dateA || startA === null || endA === null) continue;

      for (let j = i + 1; j < schedules.length; j++) {
        const b = schedules[j];
        if (a.volunteerId !== b.volunteerId) continue;

        const dateB = normalizeDateKey(b.shift?.shiftDate);
        if (dateA !== dateB) continue;

        const startB = parseMinutes(b.shift?.startTime);
        const endB = parseMinutes(b.shift?.endTime);
        if (startB === null || endB === null) continue;

        const isOverlapping = startA < endB && startB < endA;
        if (!isOverlapping) continue;

        const keyA = `${a.volunteerId}__${a.shiftId}`;
        const keyB = `${b.volunteerId}__${b.shiftId}`;
        const nameA = a.shift?.shiftName ?? `Shift #${a.shiftId}`;
        const nameB = b.shift?.shiftName ?? `Shift #${b.shiftId}`;

        result.set(keyA, [...(result.get(keyA) ?? []), nameB]);
        result.set(keyB, [...(result.get(keyB) ?? []), nameA]);
      }
    }

    return result;
  }, [schedules]);

  const rows = useMemo<VolunteerScheduleRow[]>(() => {
    const byVolunteer = new Map<number, VolunteerScheduleRow>();
    const keyword = searchVolunteer.trim().toLowerCase();

    for (const s of schedules) {
      const vName = s.volunteer?.fullName ?? `Volunteer #${s.volunteerId}`;
      const vEmail = s.volunteer?.email ?? '';
      const matchesSearch =
        !keyword || vName.toLowerCase().includes(keyword) || vEmail.toLowerCase().includes(keyword);

      if (!matchesSearch) continue;

      const eventId = s.shift?.eventId ?? 0;
      const matchesEvent = selectedEventId === 'ALL' || String(eventId) === selectedEventId;
      if (!matchesEvent) continue;

      if (onlyAssigned && !s.isAssigned) continue;

      const conflictWith = conflictMap.get(`${s.volunteerId}__${s.shiftId}`);
      const isConflict = Boolean(conflictWith && conflictWith.length > 0);
      if (onlyConflicts && !isConflict) continue;

      if (!byVolunteer.has(s.volunteerId)) {
        byVolunteer.set(s.volunteerId, {
          volunteerId: s.volunteerId,
          fullName: vName,
          email: vEmail,
          totalHours: 0,
          byDay: new Map(),
        });
      }

      const row = byVolunteer.get(s.volunteerId)!;
      const dateKey = normalizeDateKey(s.shift?.shiftDate);

      if (dateKey && weekDayKeySet.has(dateKey)) {
        const shiftHours = calcShiftHours(s.shift?.startTime, s.shift?.endTime);
        row.totalHours = Number((row.totalHours + shiftHours).toFixed(1));
      }

      if (dateKey) {
        const listForDay = row.byDay.get(dateKey) ?? [];
        listForDay.push({
          shiftId: s.shiftId,
          eventId,
          shiftName: s.shift?.shiftName ?? `Shift #${s.shiftId}`,
          timeRange: formatTimeRange(s.shift?.startTime, s.shift?.endTime),
          isAssigned: s.isAssigned,
          notes: s.notes,
          isConflict,
          conflictWith,
        });
        row.byDay.set(dateKey, listForDay);
      }
    }

    return Array.from(byVolunteer.values());
  }, [
    schedules,
    searchVolunteer,
    selectedEventId,
    onlyAssigned,
    onlyConflicts,
    conflictMap,
    weekDayKeySet,
  ]);

  const totalAssignments = schedules.length;
  const assignedCount = schedules.filter((s) => s.isAssigned).length;
  const conflictCount = conflictMap.size;
  const hasActiveFilters =
    selectedEventId !== 'ALL' || searchVolunteer.trim().length > 0 || onlyAssigned || onlyConflicts;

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
    setSearchVolunteer('');
    setOnlyAssigned(false);
    setOnlyConflicts(false);
  }

  return (
    <>
      <section className="min-h-screen bg-[#e5eae6] pb-12">
        {/* Page banner */}
        <div className="relative flex min-h-52 items-center justify-center overflow-hidden bg-[#263d30] px-6 text-center">
          <div className="absolute inset-0 bg-gradient-to-r from-black/65 to-black/35" />

          <div className="relative z-10 text-white">
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-emerald-100">
              Coordinator workspace
            </p>

            <h1 className="mt-3 text-4xl font-bold tracking-wide">SCHEDULES</h1>

            <p className="mt-3 text-base text-white/85">
              Organize event shifts, assign volunteers, and monitor time slots
            </p>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          {/* Back button, week range navigator and Assign CTA */}
          <div className="flex flex-wrap items-center justify-between gap-4 py-5">
            <Link
              to="/coordinator/events"
              className="font-semibold text-slate-800 underline underline-offset-4 hover:text-emerald-800"
            >
              ← Back to Events
            </Link>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-sm shadow-2xs">
                <button
                  type="button"
                  onClick={() => setAnchorDate((d) => addDays(d, -7))}
                  className="grid h-7 w-7 cursor-pointer place-items-center rounded-full text-slate-700 transition hover:bg-slate-100"
                  aria-label="Previous week"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="font-medium text-slate-800">
                  From {formatShortDate(weekDays[0])} to {formatShortDate(weekDays[6])}
                </span>
                <button
                  type="button"
                  onClick={() => setAnchorDate((d) => addDays(d, 7))}
                  className="grid h-7 w-7 cursor-pointer place-items-center rounded-full text-slate-700 transition hover:bg-slate-100"
                  aria-label="Next week"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={() => setAnchorDate(new Date())}
                className="rounded-full border-0 bg-white px-5 text-slate-800 hover:bg-slate-50"
              >
                Today
              </Button>

              <Button
                type="button"
                onClick={() =>
                  setFormDialog({
                    mode: 'create',
                    defaultEventId: selectedEventId,
                  })
                }
                className="rounded-full bg-[#365b35] px-6 text-white hover:bg-[#29472a]"
              >
                + Assign
              </Button>
            </div>
          </div>

          {/* Search and event filter */}
          <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_240px]">
            <Input
              type="search"
              aria-label="Search volunteers"
              placeholder="Search a volunteer..."
              value={searchVolunteer}
              onChange={(e) => setSearchVolunteer(e.target.value)}
              className="h-11 rounded-full border-0 bg-white px-5"
            />

            <Select value={selectedEventId} onValueChange={setSelectedEventId}>
              <SelectTrigger
                aria-label="Filter by event"
                className="h-11 rounded-full border-0 bg-white px-4"
              >
                <SelectValue placeholder="All events" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All events</SelectItem>
                {eventOptions.map(([id, label]) => (
                  <SelectItem key={id} value={String(id)}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Quick filter bar */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex cursor-pointer select-none items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={onlyConflicts}
                  onChange={(e) => setOnlyConflicts(e.target.checked)}
                  className="peer sr-only"
                />
                <span className="relative h-6 w-11 rounded-full bg-slate-300 transition-colors after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-[#e86a24] peer-checked:after:translate-x-5" />
                <span className="text-sm font-medium text-slate-800">
                  Conflicts{conflictCount > 0 ? ` (${conflictCount})` : ''}
                </span>
              </label>

              <label className="inline-flex cursor-pointer select-none items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={onlyAssigned}
                  onChange={(e) => setOnlyAssigned(e.target.checked)}
                  className="peer sr-only"
                />
                <span className="relative h-6 w-11 rounded-full bg-slate-300 transition-colors after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-[#365b35] peer-checked:after:translate-x-5" />
                <span className="text-sm font-medium text-slate-800">Assigned only</span>
              </label>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="cursor-pointer text-sm font-medium text-slate-700 underline underline-offset-4 hover:text-emerald-800"
                >
                  Clear filters
                </button>
              )}
            </div>

            <span
              title="Assigned schedules / Total schedules"
              className="rounded-full bg-white px-3.5 py-1 text-xs font-medium text-slate-700 shadow-2xs"
            >
              Assigned: {assignedCount}/{totalAssignments}
            </span>
          </div>

          {/* Toast feedback */}
          {toastMessage && (
            <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
              {toastMessage}
            </div>
          )}

          {/* Query error */}
          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              Failed to load schedules: {getScheduleErrorMessage(error)}
              <Button variant="outline" size="sm" className="ml-3" onClick={() => void reload()}>
                Retry
              </Button>
            </div>
          )}

          {/* Page error */}
          {pageError && (
            <div
              role="alert"
              className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              <span>{pageError}</span>

              <button type="button" onClick={() => setPageError('')} className="font-semibold">
                Dismiss
              </button>
            </div>
          )}

          {/* Schedules matrix table */}
          <ScheduleTable
            rows={rows}
            weekDays={weekDays}
            todayKey={todayKey}
            selectedEventId={selectedEventId}
            loading={loading}
            hasError={Boolean(error)}
            deleting={deleting}
            toDateKey={toIsoDateKey}
            formatDayLabel={formatShortDate}
            onQuickAssign={(volunteerId, dateKey) =>
              setFormDialog({
                mode: 'create',
                prefillVolunteerId: volunteerId,
                prefillDateKey: dateKey,
                defaultEventId: selectedEventId,
              })
            }
            onEdit={(schedule) => setFormDialog({ mode: 'edit', schedule })}
            onDelete={(target) => setDeleteTarget(target)}
          />

          {/* Legend & footer summary */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-sm text-slate-600">
            <div className="flex flex-wrap items-center gap-5 text-xs">
              <span className="inline-flex items-center gap-2">
                <span className="inline-block h-3 w-3 rounded-xs bg-[#365b35]" />
                Selected event
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="inline-block h-3 w-3 rounded-xs bg-[#d6dcd7]" />
                Other / All events
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="inline-block h-3 w-3 rounded-xs bg-[#e86a24]" />
                Time conflict
              </span>
            </div>

            <p>
              Showing {rows.length} volunteers ({totalAssignments} assignments)
            </p>
          </div>
        </div>
      </section>

      {/* Create / Edit Schedule dialog */}
      {formDialog && (
        <ScheduleFormDialog
          dialogState={formDialog}
          eventOptions={eventOptions}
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
