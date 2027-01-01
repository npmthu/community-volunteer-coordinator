import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, ChevronDown, Clock, Search, X } from 'lucide-react';
import {
  type ScheduleState,
  useCreateScheduleMutation,
  useGetShiftsQuery,
  useUpdateScheduleMutation,
} from '@/generated/graphql';
import { Button } from '@/shared/components/button';
import { Input } from '@/shared/components/Input';
import { Label } from '@/shared/components/Label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/Select';
import { getScheduleErrorMessage } from '../utils/scheduleErrors';

export interface EditableSchedule {
  volunteerId: number;
  volunteerName: string;
  shiftId: number;
  shiftName: string;
  state: ScheduleState;
  notes?: string | null;
}

export interface VolunteerOption {
  id: number;
  fullName: string;
  email?: string;
  skills?: Array<{ id: number; name: string }>;
}

export interface ExistingScheduleSlot {
  volunteerId: number;
  shiftId: number;
  shiftName: string;
  shiftDate: string;
  startTime: string;
  endTime: string;
}

export type ScheduleDialogState =
  | {
      mode: 'create';
      defaultEventId?: string;
    }
  | {
      mode: 'edit';
      schedule: EditableSchedule;
    };

interface ScheduleFormDialogProps {
  dialogState: ScheduleDialogState;
  eventOptions: Array<[number, string]>;
  volunteerOptions: VolunteerOption[];
  existingSchedules: ExistingScheduleSlot[];
  onClose: () => void;
  onSaved: (message: string) => Promise<void> | void;
}

function parseMinutes(raw?: string | null): number | null {
  if (!raw) return null;
  const timeMatch = raw.match(/^(\d{1,2}):(\d{2})/);
  if (timeMatch) {
    return Number(timeMatch[1]) * 60 + Number(timeMatch[2]);
  }
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return null;
  return d.getHours() * 60 + d.getMinutes();
}

function formatTimeRange(start?: string | null, end?: string | null): string {
  if (!start || !end) return '';
  return `${start.slice(0, 5)} - ${end.slice(0, 5)}`;
}

export function ScheduleFormDialog({
  dialogState,
  eventOptions,
  volunteerOptions,
  existingSchedules,
  onClose,
  onSaved,
}: ScheduleFormDialogProps) {
  const isEdit = dialogState.mode === 'edit';
  const waitlisted = isEdit && dialogState.schedule.state === 'WAITLISTED';

  const [eventIdInput, setEventIdInput] = useState<string>(() => {
    if (dialogState.mode !== 'create') return '';
    if (
      dialogState.defaultEventId &&
      dialogState.defaultEventId !== 'ALL' &&
      eventOptions.some(([id]) => String(id) === dialogState.defaultEventId)
    ) {
      return dialogState.defaultEventId;
    }
    return eventOptions.length > 0 ? String(eventOptions[0][0]) : '';
  });
  const [volunteerIdInput, setVolunteerIdInput] = useState('');
  const [volunteerQuery, setVolunteerQuery] = useState('');
  const [volunteerDropdownOpen, setVolunteerDropdownOpen] = useState(false);
  const volunteerPickerRef = useRef<HTMLDivElement | null>(null);

  const [shiftIdInput, setShiftIdInput] = useState('');
  const [isAssigned, setIsAssigned] = useState(() =>
    dialogState.mode === 'edit' ? dialogState.schedule.state === 'ASSIGNED' : true,
  );
  const [notes, setNotes] = useState(() =>
    dialogState.mode === 'edit' ? (dialogState.schedule.notes ?? '') : '',
  );
  const [formError, setFormError] = useState<string | null>(null);

  const parsedEventId = Number(eventIdInput);
  const hasValidEvent = Number.isInteger(parsedEventId) && parsedEventId > 0;

  const { data: shiftsData, loading: shiftsLoading } = useGetShiftsQuery({
    variables: { eventId: parsedEventId },
    skip: isEdit || !hasValidEvent,
    fetchPolicy: 'cache-and-network',
  });

  const [createSchedule, { loading: creating }] = useCreateScheduleMutation();
  const [updateSchedule, { loading: updating }] = useUpdateScheduleMutation();

  const isSubmitting = creating || updating;

  const availableShifts = useMemo(() => shiftsData?.shifts ?? [], [shiftsData]);

  const selectedShift = useMemo(
    () => availableShifts.find((s) => String(s.id) === shiftIdInput),
    [availableShifts, shiftIdInput],
  );

  const filteredVolunteers = useMemo(() => {
    const keyword = volunteerQuery.trim().toLowerCase();
    if (!keyword) return volunteerOptions;

    return volunteerOptions.filter((v) => {
      const nameMatch = v.fullName.toLowerCase().includes(keyword);
      const emailMatch = (v.email ?? '').toLowerCase().includes(keyword);
      return nameMatch || emailMatch;
    });
  }, [volunteerOptions, volunteerQuery]);

  const scheduleWarning = useMemo(() => {
    if (dialogState.mode === 'edit') {
      const target = existingSchedules.find(
        (item) =>
          item.volunteerId === dialogState.schedule.volunteerId &&
          item.shiftId === dialogState.schedule.shiftId,
      );
      if (!target || !target.shiftDate) return null;

      const startA = parseMinutes(target.startTime);
      const endA = parseMinutes(target.endTime);
      if (startA === null || endA === null) return null;

      const overlapped = existingSchedules.find((item) => {
        if (item.volunteerId !== target.volunteerId) return false;
        if (item.shiftId === target.shiftId) return false;
        if (item.shiftDate !== target.shiftDate) return false;
        const startB = parseMinutes(item.startTime);
        const endB = parseMinutes(item.endTime);
        if (startB === null || endB === null) return false;
        return startA < endB && startB < endA;
      });

      if (overlapped) {
        return `Time conflict: This schedule overlaps with "${overlapped.shiftName}" (${formatTimeRange(overlapped.startTime, overlapped.endTime)}) on ${target.shiftDate}.`;
      }
      return null;
    }

    if (!selectedShift) return null;
    const vId = Number(volunteerIdInput);
    if (!Number.isInteger(vId) || vId <= 0) return null;

    const warnings: string[] = [];

    const alreadyInShift = existingSchedules.some(
      (item) => item.volunteerId === vId && item.shiftId === selectedShift.id,
    );
    if (alreadyInShift) {
      warnings.push('This volunteer is already assigned to this shift.');
    }

    if (selectedShift.slotsLeft <= 0) {
      warnings.push('This shift has reached its maximum volunteer quota.');
    }

    const targetDate = selectedShift.shiftDate.slice(0, 10);
    const startA = parseMinutes(selectedShift.startTime);
    const endA = parseMinutes(selectedShift.endTime);

    if (startA !== null && endA !== null) {
      const overlapped = existingSchedules.find((item) => {
        if (item.volunteerId !== vId) return false;
        if (item.shiftDate !== targetDate) return false;
        const startB = parseMinutes(item.startTime);
        const endB = parseMinutes(item.endTime);
        if (startB === null || endB === null) return false;
        return startA < endB && startB < endA;
      });

      if (overlapped) {
        warnings.push(
          `Time conflict with "${overlapped.shiftName}" (${formatTimeRange(overlapped.startTime, overlapped.endTime)}) on ${targetDate}.`,
        );
      }
    }

    const selectedVolunteer = volunteerOptions.find((v) => v.id === vId);
    const requiredSkills = selectedShift.requiredSkills ?? [];
    if (selectedVolunteer && requiredSkills.length > 0) {
      const ownedSkillIds = new Set((selectedVolunteer.skills ?? []).map((sk) => sk.id));
      const missingSkills = requiredSkills
        .filter((req) => !ownedSkillIds.has(req.id))
        .map((req) => req.name);

      if (missingSkills.length > 0) {
        warnings.push(`Missing required skills: ${missingSkills.join(', ')}.`);
      }
    }

    if (selectedShift.expRequired) {
      warnings.push('Note: This shift requires previous volunteer experience.');
    }

    return warnings.length > 0 ? warnings.join(' ') : null;
  }, [dialogState, selectedShift, volunteerIdInput, existingSchedules, volunteerOptions]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        if (volunteerDropdownOpen) {
          setVolunteerDropdownOpen(false);
          return;
        }
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSubmitting, volunteerDropdownOpen, onClose]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (volunteerPickerRef.current && !volunteerPickerRef.current.contains(e.target as Node)) {
        setVolunteerDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function handleSelectVolunteer(v: VolunteerOption) {
    setVolunteerIdInput(String(v.id));
    setVolunteerQuery(v.email ? `${v.fullName} (${v.email})` : v.fullName);
    setVolunteerDropdownOpen(false);
  }

  function handleClearVolunteer() {
    setVolunteerIdInput('');
    setVolunteerQuery('');
    setVolunteerDropdownOpen(true);
  }

  async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    if (dialogState.mode === 'edit') {
      try {
        await updateSchedule({
          variables: {
            volunteerId: dialogState.schedule.volunteerId,
            shiftId: dialogState.schedule.shiftId,
            input: {
              ...(waitlisted ? {} : { isAssigned }),
              notes: notes.trim() ? notes.trim() : null,
            },
          },
        });
        await onSaved('Schedule updated.');
      } catch (err) {
        setFormError(getScheduleErrorMessage(err));
      }
      return;
    }

    const parsedVolunteerId = Number(volunteerIdInput);
    const parsedShiftId = Number(shiftIdInput);

    if (!Number.isInteger(parsedVolunteerId) || parsedVolunteerId <= 0) {
      setFormError('Please select a volunteer.');
      return;
    }
    if (!hasValidEvent) {
      setFormError('Please select an event.');
      return;
    }
    if (!Number.isInteger(parsedShiftId) || parsedShiftId <= 0) {
      setFormError('Please select a shift.');
      return;
    }

    try {
      await createSchedule({
        variables: {
          input: {
            volunteerId: parsedVolunteerId,
            shiftId: parsedShiftId,
            isAssigned: true,
            notes: notes.trim() ? notes.trim() : null,
          },
        },
      });
      await onSaved('Volunteer assigned to shift.');
    } catch (err) {
      setFormError(getScheduleErrorMessage(err));
    }
  }

  return (
    <div
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => void handleSubmit(e)}
        className="w-full max-w-md space-y-4 rounded-3xl bg-white p-6 shadow-lg"
      >
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            {isEdit ? 'Edit Schedule' : 'Assign Volunteer to Shift'}
          </h2>
          {dialogState.mode === 'edit' ? (
            <p className="mt-0.5 text-xs text-slate-500">
              {dialogState.schedule.volunteerName} — {dialogState.schedule.shiftName}
            </p>
          ) : (
            <p className="mt-0.5 text-xs text-slate-500">
              Choose a volunteer, event, and available shift
            </p>
          )}
        </div>

        {formError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
          >
            {formError}
          </div>
        )}

        {scheduleWarning && !formError && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            {scheduleWarning}
          </div>
        )}

        {!isEdit && (
          <>
            {/* Searchable Volunteer Combobox */}
            <div ref={volunteerPickerRef} className="relative space-y-1.5">
              <Label htmlFor="volunteer-search-input">Volunteer</Label>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="volunteer-search-input"
                  type="text"
                  autoComplete="off"
                  value={volunteerQuery}
                  onFocus={() => setVolunteerDropdownOpen(true)}
                  onChange={(e) => {
                    setVolunteerQuery(e.target.value);
                    setVolunteerIdInput('');
                    setVolunteerDropdownOpen(true);
                  }}
                  placeholder="Search by name or email..."
                  className="h-11 rounded-xl pr-14 pl-9"
                />
                <div className="absolute top-1/2 right-2.5 flex -translate-y-1/2 items-center gap-1">
                  {volunteerQuery && (
                    <button
                      type="button"
                      onClick={handleClearVolunteer}
                      aria-label="Clear volunteer"
                      className="grid h-6 w-6 cursor-pointer place-items-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setVolunteerDropdownOpen((prev) => !prev)}
                    aria-label="Toggle volunteer list"
                    className="grid h-6 w-6 cursor-pointer place-items-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {volunteerDropdownOpen && (
                <div className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                  {filteredVolunteers.length === 0 ? (
                    <div className="px-3.5 py-2.5 text-xs text-slate-500">
                      No matching volunteers found.
                    </div>
                  ) : (
                    filteredVolunteers.map((v) => {
                      const isSelected = String(v.id) === volunteerIdInput;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => handleSelectVolunteer(v)}
                          className={`flex w-full cursor-pointer flex-col items-start px-3.5 py-2 text-left transition ${
                            isSelected
                              ? 'bg-emerald-50 text-emerald-950'
                              : 'hover:bg-slate-50 text-slate-800'
                          }`}
                        >
                          <span className="text-sm font-medium">
                            {v.fullName}{' '}
                            {v.email && (
                              <span className="font-normal text-slate-500">({v.email})</span>
                            )}
                          </span>
                          {v.skills && v.skills.length > 0 && (
                            <span className="mt-0.5 text-[11px] text-slate-500">
                              Skills: {v.skills.map((sk) => sk.name).join(', ')}
                            </span>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Event</Label>
              <Select
                value={eventIdInput}
                onValueChange={(val) => {
                  setEventIdInput(val);
                  setShiftIdInput('');
                }}
                disabled={eventOptions.length === 0}
              >
                <SelectTrigger className="h-11 rounded-xl">
                  <SelectValue
                    placeholder={
                      eventOptions.length === 0
                        ? 'No active events available'
                        : 'Select an event...'
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {eventOptions.map(([id, title]) => (
                    <SelectItem key={id} value={String(id)}>
                      {title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Shift</Label>
              <Select
                value={shiftIdInput}
                onValueChange={setShiftIdInput}
                disabled={!hasValidEvent || shiftsLoading || availableShifts.length === 0}
              >
                <SelectTrigger className="h-11 rounded-xl">
                  <SelectValue
                    placeholder={
                      !hasValidEvent
                        ? 'Select an event first'
                        : shiftsLoading
                          ? 'Loading shifts...'
                          : availableShifts.length === 0
                            ? 'No shifts available for this event'
                            : 'Select a shift...'
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {availableShifts.map((shift) => {
                    const isFull = shift.slotsLeft <= 0;
                    return (
                      <SelectItem key={shift.id} value={String(shift.id)} disabled={isFull}>
                        {shift.shiftName} · {shift.shiftDate.slice(0, 10)} (
                        {formatTimeRange(shift.startTime, shift.endTime)}) · {shift.slotsLeft}/
                        {shift.quota} left
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        {isEdit && (
          <div className="space-y-1.5">
            <Label>Assignment Status</Label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={waitlisted}
                aria-describedby={waitlisted ? 'promotion-hint' : undefined}
                onClick={() => setIsAssigned(false)}
                aria-pressed={!isAssigned}
                className={`flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border text-xs font-bold tracking-wide transition disabled:cursor-not-allowed ${
                  !isAssigned
                    ? 'border-amber-400 bg-amber-50 text-amber-900 shadow-2xs'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Clock className="h-4 w-4" />
                {waitlisted ? 'Waitlisted' : 'Inactive'}
              </button>

              <button
                type="button"
                disabled={waitlisted}
                aria-describedby={waitlisted ? 'promotion-hint' : undefined}
                onClick={() => setIsAssigned(true)}
                aria-pressed={isAssigned}
                className={`flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border text-xs font-bold tracking-wide transition disabled:cursor-not-allowed ${
                  isAssigned
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-900 shadow-2xs'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                Assigned
              </button>
            </div>
            {waitlisted && (
              <p id="promotion-hint" className="text-sm text-amber-900">
                This volunteer is waitlisted. Use Promote in the planner to assign them.
              </p>
            )}
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="schedule-notes">{isEdit ? 'Notes' : 'Notes (optional)'}</Label>
          <Input
            id="schedule-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Assignment notes..."
            className="h-11 rounded-xl"
          />
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-full"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="rounded-full bg-[#365b35] px-6 text-white hover:bg-[#29472a]"
          >
            {isSubmitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Schedule'}
          </Button>
        </div>
      </form>
    </div>
  );
}
