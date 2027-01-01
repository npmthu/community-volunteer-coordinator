import { useState, type FormEvent } from 'react';
import {
  useCreateShiftMutation,
  useUpdateShiftMutation,
  type GetShiftsQuery,
} from '../../../generated/graphql';
import { Button, ActionButton } from '@/shared/components/button';
import { Input } from '@/shared/components/Input';
import { Dialog } from '@/shared/components/Dialog';
import { getErrorMessage } from '../utils/shiftErrors';
import { isShiftStartInFuture, normalizeDate, normalizeTime } from '../utils/dateTime';
import { MAX_SHIFT_SKILLS, ShiftSkillsSelector } from './ShiftSkillsSelector';
export type Shift = GetShiftsQuery['shifts'][number];

type Props = {
  eventId: number;
  eventTitle: string;
  eventStartDate: string;
  eventEndDate: string;
  shift: Shift | null;
  onClose: () => void;
  onSaved: () => void;
};

const labelClass = 'mb-1.5 block text-sm font-medium text-slate-700';
const sectionTitleClass =
  'mb-3 border-b border-slate-100 pb-2 text-sm font-semibold text-slate-800';

function formatDate(value: string) {
  if (!value) return 'Unavailable';

  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function toForm(shift: Shift | null) {
  return {
    shiftName: shift?.shiftName ?? '',
    shiftDate: normalizeDate(shift?.shiftDate),
    startTime: normalizeTime(shift?.startTime),
    endTime: normalizeTime(shift?.endTime),
    quota: String(shift?.quota ?? 1),
    description: shift?.description ?? '',
    expRequired: shift?.expRequired ?? false,
    skillIds: shift?.requiredSkills.map((skill) => skill.id) ?? [],
  };
}

type ShiftForm = ReturnType<typeof toForm>;

function validate(
  form: ShiftForm,
  signedUpCount: number,
  eventStartDate: string,
  eventEndDate: string,
) {
  const name = form.shiftName.trim();
  const quota = Number(form.quota);

  if (!name) return 'Please enter a shift name.';
  if (name.length > 100) return 'Shift name must not exceed 100 characters.';
  if (!form.shiftDate) return 'Please select a shift date.';

  if (!eventStartDate || !eventEndDate || eventStartDate > eventEndDate) {
    return 'Event date range is unavailable or invalid. Please try again.';
  }

  if (form.shiftDate < eventStartDate || form.shiftDate > eventEndDate) {
    return 'Shift date must be within the event date range.';
  }

  if (!form.startTime || !form.endTime) {
    return 'Please enter both start and end times.';
  }

  if (form.endTime <= form.startTime) {
    return 'End time must be later than start time.';
  }

  if (!isShiftStartInFuture(form.shiftDate, form.startTime)) {
    return 'Shift must start in the future.';
  }

  if (!Number.isInteger(quota) || quota < 1) {
    return 'Quota must be a whole number greater than zero.';
  }

  if (quota < signedUpCount) {
    return `Quota cannot be lower than the ${signedUpCount} volunteers already signed up.`;
  }

  if (form.description.length > 1000) {
    return 'Description must not exceed 1000 characters.';
  }

  if (form.skillIds.length > MAX_SHIFT_SKILLS) {
    return `Select up to ${MAX_SHIFT_SKILLS} required skills.`;
  }

  return '';
}

export function ShiftFormDialog({
  eventId,
  eventTitle,
  eventStartDate,
  eventEndDate,
  shift,
  onClose,
  onSaved,
}: Props) {
  const [form, setForm] = useState(() => toForm(shift));
  const [formError, setFormError] = useState('');

  const [createShift, { loading: creating }] = useCreateShiftMutation();
  const [updateShift, { loading: updating }] = useUpdateShiftMutation();

  const isSaving = creating || updating;

  function updateForm<K extends keyof ShiftForm>(key: K, value: ShiftForm[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
    setFormError('');
  }

  function handleClose() {
    if (!isSaving) onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSaving) return;

    const message = validate(form, shift?.signedUpCount ?? 0, eventStartDate, eventEndDate);

    setFormError(message);
    if (message) return;

    const skillsChanged =
      !shift ||
      shift.requiredSkills.length !== form.skillIds.length ||
      shift.requiredSkills.some(({ id }) => !form.skillIds.includes(id));
    const input = {
      shiftName: form.shiftName.trim(),
      shiftDate: form.shiftDate,
      startTime: form.startTime,
      endTime: form.endTime,
      quota: Number(form.quota),
      description: form.description.trim() || null,
      expRequired: form.expRequired,
      ...(skillsChanged ? { skillIds: form.skillIds } : {}),
    };

    try {
      if (shift) {
        await updateShift({ variables: { id: shift.id, input } });
      } else {
        await createShift({ variables: { input: { ...input, eventId } } });
      }
    } catch (mutationError) {
      setFormError(getErrorMessage(mutationError));
      return;
    }

    onSaved();
  }

  return (
    <Dialog
      isOpen
      onClose={handleClose}
      title={shift ? 'Edit Shift' : 'Create Shift'}
      className="max-w-xl"
      closeOnOutsideClick={!isSaving}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {/* Parent event context */}
        <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
            Parent event
          </p>

          <p className="mt-1 font-semibold text-slate-800">{eventTitle || `Event #${eventId}`}</p>

          <p className="mt-2 text-sm text-slate-600">
            Event period: {formatDate(eventStartDate)} – {formatDate(eventEndDate)}
          </p>
        </div>

        {/* Shift details */}
        <section>
          <h4 className={sectionTitleClass}>Shift details</h4>

          <div>
            <label htmlFor="shift-name" className={labelClass}>
              Shift name *
            </label>

            <Input
              id="shift-name"
              required
              maxLength={100}
              value={form.shiftName}
              onChange={(e) => updateForm('shiftName', e.target.value)}
              placeholder="e.g. Food distribution"
            />

            <p className="mt-1 text-right text-xs text-slate-400">{form.shiftName.length}/100</p>
          </div>

          <div className="mt-4">
            <label htmlFor="shift-description" className={labelClass}>
              Description
            </label>

            <textarea
              id="shift-description"
              value={form.description}
              maxLength={1000}
              onChange={(e) => updateForm('description', e.target.value)}
              rows={3}
              placeholder="Describe the responsibilities and activities of this shift..."
              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />

            <p className="mt-1 text-right text-xs text-slate-400">{form.description.length}/1000</p>
          </div>
        </section>

        {/* Schedule */}
        <section>
          <h4 className={sectionTitleClass}>Schedule</h4>

          <div>
            <label htmlFor="shift-date" className={labelClass}>
              Shift date *
            </label>

            <Input
              id="shift-date"
              required
              type="date"
              min={eventStartDate || undefined}
              max={eventEndDate || undefined}
              value={form.shiftDate}
              onChange={(e) => updateForm('shiftDate', e.target.value)}
            />

            <p className="mt-1 text-xs text-slate-500">
              Available dates: {formatDate(eventStartDate)} – {formatDate(eventEndDate)}
            </p>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="shift-start" className={labelClass}>
                Start time *
              </label>

              <Input
                id="shift-start"
                required
                type="time"
                value={form.startTime}
                onChange={(e) => updateForm('startTime', e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="shift-end" className={labelClass}>
                End time *
              </label>

              <Input
                id="shift-end"
                required
                type="time"
                value={form.endTime}
                onChange={(e) => updateForm('endTime', e.target.value)}
              />
            </div>
          </div>
        </section>

        {/* Volunteer capacity */}
        <section>
          <h4 className={sectionTitleClass}>Volunteer capacity</h4>

          <div>
            <label htmlFor="shift-quota" className={labelClass}>
              Volunteer quota *
            </label>

            <Input
              id="shift-quota"
              required
              type="number"
              min={Math.max(1, shift?.signedUpCount ?? 0)}
              step={1}
              value={form.quota}
              onChange={(e) => updateForm('quota', e.target.value)}
            />

            {shift && shift.signedUpCount > 0 && (
              <p className="mt-1 text-xs text-slate-500">
                {shift.signedUpCount} volunteers have already signed up.
              </p>
            )}
          </div>

          <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 p-3 text-sm text-slate-700 transition-colors hover:bg-slate-50">
            <input
              type="checkbox"
              checked={form.expRequired}
              onChange={(e) => updateForm('expRequired', e.target.checked)}
              className="size-4 accent-emerald-700"
            />
            Previous experience is required
          </label>

          <div className="mt-4">
            <ShiftSkillsSelector
              selectedIds={form.skillIds}
              onChange={(skillIds) => updateForm('skillIds', skillIds)}
              disabled={isSaving}
            />
          </div>
        </section>

        {/* Validation / API error */}
        {formError && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {formError}
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
          <Button type="button" variant="outline" onClick={handleClose} disabled={isSaving}>
            Cancel
          </Button>

          <ActionButton type="submit" disabled={isSaving}>
            {isSaving ? 'Saving...' : shift ? 'Save Changes' : 'Create Shift'}
          </ActionButton>
        </div>
      </form>
    </Dialog>
  );
}
