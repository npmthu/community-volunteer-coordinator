import { useEffect, useMemo, useState } from 'react';
import {
  useCreateScheduleMutation,
  useGetShiftsQuery,
  useUpdateScheduleMutation,
} from '@/generated/graphql';
import { Button } from '@/shared/components/Button';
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
  isAssigned: boolean;
  notes?: string | null;
}

export interface VolunteerOption {
  id: number;
  fullName: string;
  email?: string;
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
      prefillVolunteerId?: number;
      prefillDateKey?: string;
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

  const [eventIdInput, setEventIdInput] = useState<string>(() => {
    if (dialogState.mode !== 'create') return '';
    if (dialogState.defaultEventId && dialogState.defaultEventId !== 'ALL') {
      return dialogState.defaultEventId;
    }
    return eventOptions.length > 0 ? String(eventOptions[0][0]) : '';
  });
  const [volunteerIdInput, setVolunteerIdInput] = useState(() =>
    dialogState.mode === 'create' && dialogState.prefillVolunteerId
      ? String(dialogState.prefillVolunteerId)
      : '',
  );
  const [shiftIdInput, setShiftIdInput] = useState('');
  const [isAssigned, setIsAssigned] = useState(() =>
    dialogState.mode === 'edit' ? dialogState.schedule.isAssigned : true,
  );
  const [notes, setNotes] = useState(() => {
    if (dialogState.mode === 'edit') {
      return dialogState.schedule.notes ?? '';
    }
    return '';
  });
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

  const availableShifts = useMemo(() => {
    const all = shiftsData?.shifts ?? [];
    if (dialogState.mode === 'create' && dialogState.prefillDateKey) {
      const sameDay = all.filter((s) => s.shiftDate.slice(0, 10) === dialogState.prefillDateKey);
      return sameDay.length > 0 ? sameDay : all;
    }
    return all;
  }, [shiftsData, dialogState]);

  const selectedShift = useMemo(
    () => availableShifts.find((s) => String(s.id) === shiftIdInput),
    [availableShifts, shiftIdInput],
  );

  // Cảnh báo nghiệp vụ trước khi submit: trùng ca, trùng giờ, hoặc đầy quota
  const scheduleWarning = useMemo(() => {
    if (isEdit || !selectedShift) return null;
    const vId = Number(volunteerIdInput);
    if (!Number.isInteger(vId) || vId <= 0) return null;

    const alreadyInShift = existingSchedules.some(
      (item) => item.volunteerId === vId && item.shiftId === selectedShift.id,
    );
    if (alreadyInShift) {
      return 'This volunteer is already assigned to this exact shift.';
    }

    if (selectedShift.slotsLeft <= 0) {
      return 'This shift has reached its maximum volunteer quota.';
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
        return `Time conflict with "${overlapped.shiftName}" (${formatTimeRange(overlapped.startTime, overlapped.endTime)}) on ${targetDate}.`;
      }
    }

    return null;
  }, [isEdit, selectedShift, volunteerIdInput, existingSchedules]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSubmitting, onClose]);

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
              isAssigned,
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
      setFormError('Please select or enter a valid Volunteer ID.');
      return;
    }
    if (!Number.isInteger(parsedShiftId) || parsedShiftId <= 0) {
      setFormError('Please select or enter a valid Shift ID.');
      return;
    }

    try {
      await createSchedule({
        variables: {
          input: {
            volunteerId: parsedVolunteerId,
            shiftId: parsedShiftId,
            isAssigned,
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
          ) : dialogState.prefillDateKey ? (
            <p className="mt-0.5 text-xs text-emerald-700">
              Target date: {dialogState.prefillDateKey}
            </p>
          ) : null}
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
            <div className="space-y-1.5">
              <Label htmlFor="volunteer-id">Volunteer</Label>
              {volunteerOptions.length > 0 && (
                <Select
                  value={
                    volunteerOptions.some((v) => String(v.id) === volunteerIdInput)
                      ? volunteerIdInput
                      : ''
                  }
                  onValueChange={(val) => setVolunteerIdInput(val)}
                >
                  <SelectTrigger className="h-11 rounded-xl">
                    <SelectValue placeholder="Quick pick from scheduled volunteers..." />
                  </SelectTrigger>
                  <SelectContent>
                    {volunteerOptions.map((v) => (
                      <SelectItem key={v.id} value={String(v.id)}>
                        {v.fullName} (#{v.id})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <Input
                id="volunteer-id"
                type="number"
                min={1}
                required
                value={volunteerIdInput}
                onChange={(e) => setVolunteerIdInput(e.target.value)}
                placeholder="Or enter Volunteer ID (e.g. 2)"
                className="h-11 rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="event-id">Event ID (to load shifts)</Label>
              {eventOptions.length > 0 && (
                <Select
                  value={
                    eventOptions.some(([id]) => String(id) === eventIdInput) ? eventIdInput : ''
                  }
                  onValueChange={(val) => {
                    setEventIdInput(val);
                    setShiftIdInput('');
                  }}
                >
                  <SelectTrigger className="h-11 rounded-xl">
                    <SelectValue placeholder="Quick pick from active events..." />
                  </SelectTrigger>
                  <SelectContent>
                    {eventOptions.map(([id, label]) => (
                      <SelectItem key={id} value={String(id)}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <Input
                id="event-id"
                type="number"
                min={1}
                value={eventIdInput}
                onChange={(e) => {
                  setEventIdInput(e.target.value);
                  setShiftIdInput('');
                }}
                placeholder="Enter Event ID (e.g. 1)"
                className="h-11 rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="shift-id">Shift</Label>
              <Select
                value={
                  availableShifts.some((s) => String(s.id) === shiftIdInput) ? shiftIdInput : ''
                }
                onValueChange={setShiftIdInput}
                disabled={!hasValidEvent || shiftsLoading || availableShifts.length === 0}
              >
                <SelectTrigger className="h-11 rounded-xl">
                  <SelectValue
                    placeholder={
                      !hasValidEvent
                        ? 'Enter Event ID first'
                        : shiftsLoading
                          ? 'Loading shifts...'
                          : availableShifts.length === 0
                            ? 'No shifts found for this event'
                            : 'Select a shift'
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {availableShifts.map((shift) => {
                    const isFull = shift.slotsLeft <= 0;

                    return (
                      <SelectItem key={shift.id} value={String(shift.id)} disabled={isFull}>
                        {shift.shiftName} ({shift.shiftDate.slice(0, 10)} ·{' '}
                        {formatTimeRange(shift.startTime, shift.endTime)}) [{shift.signedUpCount}/
                        {shift.quota}]
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              <Input
                id="shift-id"
                type="number"
                min={1}
                required
                value={shiftIdInput}
                onChange={(e) => setShiftIdInput(e.target.value)}
                placeholder="Or enter Shift ID directly (e.g. 1)"
                className="h-11 rounded-xl"
              />
            </div>
          </>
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

        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-800">
          <input
            type="checkbox"
            checked={isAssigned}
            onChange={(e) => setIsAssigned(e.target.checked)}
          />
          {isEdit ? 'Assigned' : 'Mark as Assigned immediately'}
        </label>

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
