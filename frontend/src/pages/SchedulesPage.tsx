import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  useGetSchedulesQuery,
  useCreateScheduleMutation,
  useUpdateScheduleMutation,
  useDeleteScheduleMutation,
} from '@/generated/graphql';
import { Button } from '@/shared/components/Button';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { Input } from '@/shared/components/Input';
import { Label } from '@/shared/components/Label';
import { cn } from '@/shared/utils/cn';

interface GraphQLErrorItem {
  message?: string;
  extensions?: {
    code?: string;
  };
}

function getScheduleErrorMessage(error: unknown, fallback = 'Schedule action failed.'): string {
  if (typeof error === 'object' && error !== null && 'graphQLErrors' in error) {
    const gqlErrors = (error as { graphQLErrors?: GraphQLErrorItem[] }).graphQLErrors;
    const firstError = Array.isArray(gqlErrors) ? gqlErrors[0] : undefined;
    const gqlCode = firstError?.extensions?.code;
    const gqlMessage = firstError?.message;

    switch (gqlCode) {
      case 'CONFLICT':
        return 'This volunteer already has a schedule for this shift.';
      case 'BAD_USER_INPUT':
        if (gqlMessage?.toLowerCase().includes('quota')) {
          return 'This shift has reached its maximum volunteer quota.';
        }
        if (gqlMessage?.toLowerCase().includes('volunteer role')) {
          return 'Only accounts with the VOLUNTEER role can be assigned to a shift.';
        }
        return gqlMessage || 'Invalid schedule assignment input.';
      case 'FORBIDDEN':
        return 'You do not have permission to perform this action.';
      case 'UNAUTHENTICATED':
        return 'Your session has expired. Please sign in again.';
      case 'NOT_FOUND':
        return 'Volunteer, shift, or schedule assignment was not found.';
      default:
        return gqlMessage || fallback;
    }
  }

  if (error instanceof Error) {
    return error.message || fallback;
  }

  return fallback;
}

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

function calcShiftHours(startTime?: string | null, endTime?: string | null): number {
  if (!startTime || !endTime) return 0;

  const timeMatchStart = startTime.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  const timeMatchEnd = endTime.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);

  if (timeMatchStart && timeMatchEnd) {
    const startMinutes =
      Number(timeMatchStart[1]) * 60 +
      Number(timeMatchStart[2]) +
      Number(timeMatchStart[3] ?? 0) / 60;
    const endMinutes =
      Number(timeMatchEnd[1]) * 60 + Number(timeMatchEnd[2]) + Number(timeMatchEnd[3] ?? 0) / 60;
    const diff = (endMinutes - startMinutes) / 60;
    return diff > 0 ? Number(diff.toFixed(1)) : 0;
  }

  const startMs = new Date(startTime).getTime();
  const endMs = new Date(endTime).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) return 0;
  return Number(((endMs - startMs) / (1000 * 60 * 60)).toFixed(1));
}

function formatShortDate(date: Date): string {
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
  });
}

interface EditingScheduleState {
  volunteerId: number;
  volunteerName: string;
  shiftId: number;
  shiftName: string;
  isAssigned: boolean;
  notes: string;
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
  const [onlyAssigned, setOnlyAssigned] = useState<boolean | undefined>(undefined);
  const [onlyConflicts, setOnlyConflicts] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Assign (Create) modal state
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [volunteerIdInput, setVolunteerIdInput] = useState('');
  const [shiftIdInput, setShiftIdInput] = useState('');
  const [isAssignedInput, setIsAssignedInput] = useState(true);
  const [notesInput, setNotesInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Edit (Update) modal state
  const [editingSchedule, setEditingSchedule] = useState<EditingScheduleState | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState<DeleteScheduleTarget | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { data, loading, error, refetch } = useGetSchedulesQuery({
    variables: {
      isAssigned: onlyAssigned,
    },
    fetchPolicy: 'cache-and-network',
  });

  const [createSchedule, { loading: creating }] = useCreateScheduleMutation();
  const [updateSchedule, { loading: updating }] = useUpdateScheduleMutation();
  const [deleteSchedule, { loading: deleting }] = useDeleteScheduleMutation();

  const todayKey = useMemo(() => toIsoDateKey(new Date()), []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsAssignOpen(false);
        setEditingSchedule(null);
        if (!deleting) {
          setDeleteTarget(null);
          setDeleteError(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleting]);

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, idx) => addDays(anchorDate, idx)),
    [anchorDate],
  );

  const eventOptions = useMemo(() => {
    const map = new Map<number, string>();
    for (const item of data?.schedules ?? []) {
      const eventId = item.shift?.eventId;
      if (eventId != null && !map.has(eventId)) {
        map.set(eventId, `Event #${eventId}`);
      }
    }
    return Array.from(map.entries());
  }, [data?.schedules]);

  const rows = useMemo(() => {
    const allSchedules = data?.schedules ?? [];

    const conflictKeyCounts = new Map<string, number>();
    for (const s of allSchedules) {
      const dateKey = normalizeDateKey(s.shift?.shiftDate);
      if (!dateKey) continue;
      const key = `${s.volunteerId}__${dateKey}`;
      conflictKeyCounts.set(key, (conflictKeyCounts.get(key) ?? 0) + 1);
    }

    const byVolunteer = new Map<
      number,
      {
        volunteerId: number;
        fullName: string;
        email: string;
        totalHours: number;
        byDay: Map<
          string,
          Array<{
            shiftId: number;
            eventId: number;
            shiftName: string;
            isAssigned: boolean;
            notes?: string | null;
            isConflict: boolean;
          }>
        >;
      }
    >();

    for (const s of allSchedules) {
      const vName = s.volunteer?.fullName ?? `Volunteer #${s.volunteerId}`;
      const vEmail = s.volunteer?.email ?? '';
      const matchesSearch =
        !searchVolunteer.trim() ||
        vName.toLowerCase().includes(searchVolunteer.trim().toLowerCase()) ||
        vEmail.toLowerCase().includes(searchVolunteer.trim().toLowerCase());

      if (!matchesSearch) continue;

      const eventId = s.shift?.eventId ?? 0;
      const matchesEvent = selectedEventId === 'ALL' || String(eventId) === selectedEventId;
      if (!matchesEvent) continue;

      const dateKey = normalizeDateKey(s.shift?.shiftDate);
      const isConflict = dateKey
        ? (conflictKeyCounts.get(`${s.volunteerId}__${dateKey}`) ?? 0) > 1
        : false;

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
      const shiftHours = calcShiftHours(s.shift?.startTime, s.shift?.endTime);
      row.totalHours = Number((row.totalHours + shiftHours).toFixed(1));

      if (dateKey) {
        const listForDay = row.byDay.get(dateKey) ?? [];
        listForDay.push({
          shiftId: s.shiftId,
          eventId,
          shiftName: s.shift?.shiftName ?? `Shift #${s.shiftId}`,
          isAssigned: s.isAssigned,
          notes: s.notes,
          isConflict,
        });
        row.byDay.set(dateKey, listForDay);
      }
    }

    return Array.from(byVolunteer.values());
  }, [data?.schedules, searchVolunteer, selectedEventId, onlyConflicts]);

  const totalAssignments = data?.schedules?.length ?? 0;
  const assignedCount = (data?.schedules ?? []).filter((s) => s.isAssigned).length;
  const hasActiveFilters =
    selectedEventId !== 'ALL' ||
    searchVolunteer.trim().length > 0 ||
    onlyAssigned === true ||
    onlyConflicts;

  const openAssignModal = (prefillVolunteerId?: number, prefillDateKey?: string) => {
    setFormError(null);
    setActionError(null);
    setVolunteerIdInput(prefillVolunteerId ? String(prefillVolunteerId) : '');
    setShiftIdInput('');
    setIsAssignedInput(true);
    setNotesInput(prefillDateKey ? `Scheduled for ${prefillDateKey}` : '');
    setIsAssignOpen(true);
  };

  const handleCreateAssign = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    setActionError(null);

    const parsedVolunteerId = Number(volunteerIdInput);
    const parsedShiftId = Number(shiftIdInput);

    if (!Number.isInteger(parsedVolunteerId) || parsedVolunteerId <= 0) {
      setFormError('Volunteer ID must be a positive integer.');
      return;
    }
    if (!Number.isInteger(parsedShiftId) || parsedShiftId <= 0) {
      setFormError('Shift ID must be a positive integer.');
      return;
    }

    try {
      await createSchedule({
        variables: {
          input: {
            volunteerId: parsedVolunteerId,
            shiftId: parsedShiftId,
            isAssigned: isAssignedInput,
            notes: notesInput.trim() ? notesInput.trim() : null,
          },
        },
      });
      setIsAssignOpen(false);
      setVolunteerIdInput('');
      setShiftIdInput('');
      setIsAssignedInput(true);
      setNotesInput('');
      setToastMessage('Volunteer assigned to shift.');
      await refetch();
    } catch (err) {
      setFormError(getScheduleErrorMessage(err));
    }
  };

  const handleUpdateSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingSchedule) return;

    setEditError(null);
    setActionError(null);

    try {
      await updateSchedule({
        variables: {
          volunteerId: editingSchedule.volunteerId,
          shiftId: editingSchedule.shiftId,
          input: {
            isAssigned: editingSchedule.isAssigned,
            notes: editingSchedule.notes.trim() ? editingSchedule.notes.trim() : null,
          },
        },
      });
      setEditingSchedule(null);
      setToastMessage('Schedule updated.');
      await refetch();
    } catch (err) {
      setEditError(getScheduleErrorMessage(err));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    setDeleteError(null);
    setActionError(null);

    try {
      await deleteSchedule({
        variables: {
          volunteerId: deleteTarget.volunteerId,
          shiftId: deleteTarget.shiftId,
        },
      });
      const removedName = deleteTarget.shiftName;
      setDeleteTarget(null);
      setToastMessage(`Removed "${removedName}".`);
      await refetch();
    } catch (err) {
      setDeleteError(getScheduleErrorMessage(err));
    }
  };

  const handleClearFilters = () => {
    setSelectedEventId('ALL');
    setSearchVolunteer('');
    setOnlyAssigned(undefined);
    setOnlyConflicts(false);
  };

  return (
    <div className="min-h-screen bg-[#E3EBE4] text-[#243026] pb-12">
      {/* Hero Banner */}
      <section className="bg-[#243026] text-white py-11 px-6 text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#B8C7BA]">
          Coordinator workspace
        </p>
        <h1 className="mt-2 font-serif text-3xl sm:text-4xl tracking-wide uppercase">Schedule</h1>
        <p className="mt-2 text-sm text-[#D6DCD7] italic">
          Organize event shifts, assign volunteers, and monitor time slots
        </p>
      </section>

      <div className="mx-auto max-w-6xl px-4 sm:px-6 mt-6 space-y-4">
        {/* Top bar: Back to Events | Date Range | Today + Assign */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/coordinator/events"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#3C4A3F] hover:text-[#243026] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to events
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-full border border-[#CBD4CD] text-sm shadow-2xs">
              <button
                type="button"
                onClick={() => setAnchorDate((d) => addDays(d, -7))}
                className="grid h-6 w-6 place-items-center rounded-full text-[#3C4A3F] transition hover:bg-[#CBD4CD] cursor-pointer"
                aria-label="Previous week"
                title="Previous week"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="font-medium text-[#243026]">
                From {formatShortDate(weekDays[0])} to {formatShortDate(weekDays[6])}
              </span>
              <button
                type="button"
                onClick={() => setAnchorDate((d) => addDays(d, 7))}
                className="grid h-6 w-6 place-items-center rounded-full text-[#3C4A3F] transition hover:bg-[#CBD4CD] cursor-pointer"
                aria-label="Next week"
                title="Next week"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={() => setAnchorDate(new Date())}
              className="bg-white border-[#CBD4CD] text-[#243026] hover:bg-[#D6DCD7]/50 rounded-full px-4"
            >
              Today
            </Button>

            <Button
              type="button"
              onClick={() => openAssignModal()}
              className="bg-[#3F5139] hover:bg-[#32432D] text-white rounded-full px-5"
            >
              + Assign
            </Button>
          </div>
        </div>

        {/* Filter bar */}
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            aria-label="Filter by event"
            className="h-10 rounded-xl border border-[#CBD4CD] bg-white px-3 text-sm text-[#243026] focus:outline-none focus:ring-2 focus:ring-[#3F5139]/30"
          >
            <option value="ALL">Event: all events</option>
            {eventOptions.map(([id, label]) => (
              <option key={id} value={String(id)}>
                {label}
              </option>
            ))}
          </select>

          <Input
            value={searchVolunteer}
            onChange={(e) => setSearchVolunteer(e.target.value)}
            placeholder="Search volunteer by name or email..."
            className="w-72 bg-white border-[#CBD4CD] rounded-xl"
          />

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="ml-auto text-sm font-medium underline text-[#5A685D] hover:text-[#243026] cursor-pointer"
            >
              Clear Filters
            </button>
          )}
        </div>

        {/* Sub-bar: Conflicts toggle | Assigned & ratio */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyConflicts}
              onChange={(e) => setOnlyConflicts(e.target.checked)}
              className="sr-only peer"
            />
            <span className="w-11 h-6 bg-[#CBD4CD] peer-checked:bg-[#3F5139] rounded-full relative transition-colors after:content-[''] after:w-5 after:h-5 after:bg-white after:rounded-full after:absolute after:top-0.5 after:left-0.5 peer-checked:after:translate-x-5 after:transition-transform" />
            <span className="text-sm font-medium text-[#243026]">Conflicts</span>
          </label>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOnlyAssigned((prev) => (prev === true ? undefined : true))}
              className={cn(
                'text-sm underline cursor-pointer',
                onlyAssigned === true
                  ? 'font-semibold text-[#3F5139]'
                  : 'text-[#3C4A3F] hover:text-[#243026]',
              )}
            >
              Assigned only
            </button>
            <span
              title="Assigned schedules / Total schedules"
              className="px-3 py-1 rounded-full bg-white text-xs font-medium text-[#3C4A3F] border border-[#CBD4CD]"
            >
              {assignedCount}/{totalAssignments}
            </span>
          </div>
        </div>

        {toastMessage && (
          <div className="rounded-2xl bg-white border border-[#CBD4CD] px-4 py-2.5 text-sm font-medium text-[#32432D] shadow-2xs">
            {toastMessage}
          </div>
        )}

        {(error || actionError) && (
          <div
            role="alert"
            className="rounded-2xl bg-white border border-red-200 px-4 py-3 text-sm text-red-600 shadow-2xs"
          >
            {actionError || getScheduleErrorMessage(error)}
          </div>
        )}

        {/* 7-day Matrix */}
        <div className="bg-white rounded-3xl overflow-x-auto shadow-2xs border border-[#CBD4CD]/60">
          <table className="w-full text-left border-collapse min-w-[880px]">
            <thead>
              <tr className="bg-[#D6DCD7] text-[#243026] text-xs font-semibold">
                <th className="py-3.5 px-4">Volunteer</th>
                <th className="py-3.5 px-3 text-center">Hours</th>
                {weekDays.map((day, idx) => {
                  const key = toIsoDateKey(day);
                  const isToday = key === todayKey;
                  return (
                    <th
                      key={key}
                      className={cn(
                        'py-3 px-3 text-center',
                        isToday && 'bg-[#C5D1C7] text-[#243026]',
                      )}
                    >
                      <div>Day {idx + 1}</div>
                      <div className="text-[11px] font-normal text-[#5A685D]">
                        {formatShortDate(day)}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading && !data ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-[#5A685D]">
                    Loading schedules...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center">
                    <CalendarDays className="mx-auto h-9 w-9 text-[#8B988E]" />
                    <p className="mt-2 font-semibold text-[#243026]">No schedules found</p>
                    <p className="mt-1 text-xs text-[#5A685D]">
                      No schedules match the current filters.
                    </p>
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.volunteerId} className="hover:bg-[#E3EBE4]/30 transition-colors">
                    <td className="py-4 px-4">
                      <div className="font-medium text-[#243026]">{row.fullName}</div>
                      {row.email && <div className="text-xs text-[#6B786E]">{row.email}</div>}
                    </td>
                    <td className="py-4 px-3 text-center font-medium text-[#3C4A3F]">
                      {row.totalHours}h
                    </td>
                    {weekDays.map((day) => {
                      const key = toIsoDateKey(day);
                      const items = row.byDay.get(key) ?? [];
                      return (
                        <td key={key} className="py-3 px-2 text-center align-middle">
                          {items.length === 0 ? (
                            <button
                              type="button"
                              onClick={() => openAssignModal(row.volunteerId, key)}
                              title={`Assign shift for ${row.fullName} on ${formatShortDate(day)}`}
                              className="w-full py-2 rounded-xl text-[#8B988E] hover:text-[#3F5139] hover:bg-[#E3EBE4]/60 transition-colors cursor-pointer"
                            >
                              -
                            </button>
                          ) : (
                            <div className="flex flex-col items-center gap-1.5">
                              {items.map((slot) => {
                                const isSelectedEvent =
                                  selectedEventId !== 'ALL' &&
                                  String(slot.eventId) === selectedEventId;

                                return (
                                  <div
                                    key={`${row.volunteerId}-${slot.shiftId}`}
                                    className={cn(
                                      'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium shadow-2xs',
                                      slot.isConflict
                                        ? 'bg-[#e86a24] text-white'
                                        : isSelectedEvent
                                          ? 'bg-[#3F5139] text-white'
                                          : 'bg-[#D6DCD7] text-[#243026]',
                                    )}
                                    title={
                                      slot.notes
                                        ? `${slot.shiftName} (${slot.isAssigned ? 'Assigned' : 'Draft'}) — ${slot.notes}`
                                        : `${slot.shiftName} (${slot.isAssigned ? 'Assigned' : 'Draft'})`
                                    }
                                  >
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditError(null);
                                        setEditingSchedule({
                                          volunteerId: row.volunteerId,
                                          volunteerName: row.fullName,
                                          shiftId: slot.shiftId,
                                          shiftName: slot.shiftName,
                                          isAssigned: slot.isAssigned,
                                          notes: slot.notes ?? '',
                                        });
                                      }}
                                      className="hover:underline cursor-pointer"
                                    >
                                      {slot.shiftName}
                                      {!slot.isAssigned ? ' · Draft' : ''}
                                    </button>
                                    <button
                                      type="button"
                                      disabled={deleting}
                                      onClick={() => {
                                        setDeleteError(null);
                                        setDeleteTarget({
                                          volunteerId: row.volunteerId,
                                          volunteerName: row.fullName,
                                          shiftId: slot.shiftId,
                                          shiftName: slot.shiftName,
                                        });
                                      }}
                                      aria-label={`Remove ${slot.shiftName}`}
                                      className="ml-0.5 opacity-75 hover:opacity-100 cursor-pointer disabled:opacity-40"
                                    >
                                      ×
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 text-xs text-[#5A685D]">
          <div className="flex flex-wrap items-center gap-6">
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 rounded-xs bg-[#3F5139] inline-block" />
              Selected event
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 rounded-xs bg-[#8B988E] inline-block" />
              Other events / All events
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 rounded-xs bg-[#e86a24] inline-block" />
              Conflict
            </span>
          </div>
          <span>
            Tip: Click a shift pill to edit status or notes; click &ldquo;-&rdquo; to quick-assign.
          </span>
        </div>
      </div>

      {/* Assign (Create) Modal */}
      {isAssignOpen && (
        <div
          onClick={() => !creating && setIsAssignOpen(false)}
          className="fixed inset-0 bg-black/45 flex items-center justify-center p-4 z-50"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateAssign}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-lg border border-[#CBD4CD]/60 space-y-4"
          >
            <h2 className="text-lg font-semibold text-[#243026]">Assign Volunteer to Shift</h2>

            {formError && (
              <div
                role="alert"
                className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-600"
              >
                {formError}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="volunteer-id" className="text-[#3C4A3F]">
                Volunteer ID
              </Label>
              <Input
                id="volunteer-id"
                type="number"
                min={1}
                required
                value={volunteerIdInput}
                onChange={(e) => setVolunteerIdInput(e.target.value)}
                placeholder="e.g. 2"
                className="rounded-xl border-[#CBD4CD]"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="shift-id" className="text-[#3C4A3F]">
                Shift ID
              </Label>
              <Input
                id="shift-id"
                type="number"
                min={1}
                required
                value={shiftIdInput}
                onChange={(e) => setShiftIdInput(e.target.value)}
                placeholder="e.g. 1"
                className="rounded-xl border-[#CBD4CD]"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="schedule-notes" className="text-[#3C4A3F]">
                Notes (optional)
              </Label>
              <Input
                id="schedule-notes"
                value={notesInput}
                onChange={(e) => setNotesInput(e.target.value)}
                placeholder="Assignment notes..."
                className="rounded-xl border-[#CBD4CD]"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-[#243026] cursor-pointer">
              <input
                type="checkbox"
                checked={isAssignedInput}
                onChange={(e) => setIsAssignedInput(e.target.checked)}
              />
              Mark as Assigned immediately
            </label>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAssignOpen(false)}
                disabled={creating}
                className="rounded-full"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={creating}
                className="bg-[#3F5139] hover:bg-[#32432D] text-white rounded-full px-5"
              >
                {creating ? 'Saving...' : 'Create Schedule'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Update Schedule Modal */}
      {editingSchedule && (
        <div
          onClick={() => !updating && setEditingSchedule(null)}
          className="fixed inset-0 bg-black/45 flex items-center justify-center p-4 z-50"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleUpdateSubmit}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-lg border border-[#CBD4CD]/60 space-y-4"
          >
            <div>
              <h2 className="text-lg font-semibold text-[#243026]">Edit Schedule</h2>
              <p className="text-xs text-[#6B786E] mt-0.5">
                {editingSchedule.volunteerName} — {editingSchedule.shiftName}
              </p>
            </div>

            {editError && (
              <div
                role="alert"
                className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-600"
              >
                {editError}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="edit-schedule-notes" className="text-[#3C4A3F]">
                Notes
              </Label>
              <Input
                id="edit-schedule-notes"
                value={editingSchedule.notes}
                onChange={(e) =>
                  setEditingSchedule((prev) => (prev ? { ...prev, notes: e.target.value } : null))
                }
                placeholder="Assignment notes..."
                className="rounded-xl border-[#CBD4CD]"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-[#243026] cursor-pointer">
              <input
                type="checkbox"
                checked={editingSchedule.isAssigned}
                onChange={(e) =>
                  setEditingSchedule((prev) =>
                    prev ? { ...prev, isAssigned: e.target.checked } : null,
                  )
                }
              />
              Assigned
            </label>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingSchedule(null)}
                disabled={updating}
                className="rounded-full"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={updating}
                className="bg-[#3F5139] hover:bg-[#32432D] text-white rounded-full px-5"
              >
                {updating ? 'Updating...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Schedule Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => {
          if (deleting) return;
          setDeleteTarget(null);
          setDeleteError(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Remove schedule?"
        confirmLabel="Remove schedule"
        isPending={deleting}
        pendingLabel="Removing..."
      >
        <p>
          Are you sure you want to remove &ldquo;{deleteTarget?.shiftName}&rdquo; for{' '}
          {deleteTarget?.volunteerName}? This action cannot be undone.
        </p>
        {deleteError && (
          <p className="mt-3 text-sm text-red-600" role="alert">
            {deleteError}
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}
