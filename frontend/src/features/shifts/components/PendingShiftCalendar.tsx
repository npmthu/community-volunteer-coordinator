import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import type { CreateShiftMutationVariables } from '@/generated/graphql';
import { MAX_SHIFT_SKILLS, ShiftSkillsSelector } from './ShiftSkillsSelector';
import { isShiftStartInFuture } from '../utils/dateTime';
import { ActionButton, Button } from '@/shared/components/button';

export type PendingShift = Omit<CreateShiftMutationVariables['input'], 'eventId'>;

type Props = {
  shifts: PendingShift[];
  onChange: (shifts: PendingShift[]) => void;
  eventStartDate: string;
  eventEndDate: string;
  disabled?: boolean;
};

const emptyShift: PendingShift = {
  shiftName: '',
  shiftDate: '',
  startTime: '',
  endTime: '',
  quota: 1,
  description: '',
  expRequired: false,
  skillIds: [],
};

export function PendingShiftCalendar({
  shifts,
  onChange,
  eventStartDate,
  eventEndDate,
  disabled = false,
}: Props) {
  const [form, setForm] = useState<PendingShift>(emptyShift);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [error, setError] = useState('');

  const dateRangeInvalid = !eventStartDate || !eventEndDate || eventEndDate < eventStartDate;

  function update<K extends keyof PendingShift>(key: K, value: PendingShift[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function resetForm() {
    setForm(emptyShift);
    setEditingIndex(null);
    setError('');
  }

  function saveShift() {
    const name = form.shiftName.trim();

    if (!name) return setError('Please enter a shift name.');
    if (name.length > 100) return setError('Shift name must not exceed 100 characters.');
    if (!form.shiftDate) return setError('Please select a shift date.');
    if (form.shiftDate < eventStartDate || form.shiftDate > eventEndDate) {
      return setError('Shift date must be within the event date range.');
    }
    if (!form.startTime || !form.endTime) {
      return setError('Please enter both start and end times.');
    }
    if (form.endTime <= form.startTime) {
      return setError('End time must be later than start time.');
    }
    if (!isShiftStartInFuture(form.shiftDate, form.startTime)) {
      return setError('Shift must start in the future.');
    }
    if (!Number.isInteger(Number(form.quota)) || Number(form.quota) < 1) {
      return setError('Quota must be a whole number greater than zero.');
    }
    if ((form.description ?? '').length > 1000) {
      return setError('Description must not exceed 1000 characters.');
    }
    if ((form.skillIds?.length ?? 0) > MAX_SHIFT_SKILLS) {
      return setError(`Select up to ${MAX_SHIFT_SKILLS} required skills.`);
    }

    const next = [...shifts];
    const value = {
      ...form,
      shiftName: name,
      quota: Number(form.quota),
      description: form.description?.trim() || null,
    };

    if (editingIndex === null) next.push(value);
    else next[editingIndex] = value;

    onChange(next);
    resetForm();
  }

  function editShift(index: number) {
    setForm({
      ...shifts[index],
      skillIds: shifts[index].skillIds ?? [],
    });
    setEditingIndex(index);
    setError('');
  }

  function removeShift(index: number) {
    onChange(shifts.filter((_, i) => i !== index));

    if (editingIndex === index) {
      resetForm();
    } else if (editingIndex !== null && index < editingIndex) {
      setEditingIndex(editingIndex - 1);
    }
  }

  return (
    <section className="space-y-4 rounded-xl border border-slate-200 p-4">
      <div>
        <h2 className="font-semibold text-slate-900">Shift Calendar</h2>
        <p className="mt-1 text-sm text-slate-500">
          Add the work shifts for this event. You can add multiple shifts.
        </p>
      </div>

      {shifts.length > 0 && (
        <div className="space-y-2">
          {shifts.map((shift, index) => (
            <div
              key={`${shift.shiftDate}-${index}`}
              className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 p-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{shift.shiftName}</p>
                <p className="text-xs text-slate-500">
                  {shift.shiftDate} · {shift.startTime}–{shift.endTime} · Quota: {shift.quota}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => editShift(index)}
                  aria-label={`Edit ${shift.shiftName}`}
                  className="rounded p-2 hover:bg-slate-200 disabled:opacity-50"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => removeShift(index)}
                  aria-label={`Remove ${shift.shiftName}`}
                  className="rounded p-2 text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium">
          Shift name *
          <input
            value={form.shiftName}
            maxLength={100}
            onChange={(e) => update('shiftName', e.target.value)}
            className="mt-1 w-full rounded-lg border p-2"
            placeholder="e.g. Food distribution"
            disabled={disabled}
          />
        </label>
        <label className="text-sm font-medium">
          Shift date *
          <input
            type="date"
            min={eventStartDate || undefined}
            max={eventEndDate || undefined}
            value={form.shiftDate}
            onChange={(e) => update('shiftDate', e.target.value)}
            className="mt-1 w-full rounded-lg border p-2"
            disabled={disabled || dateRangeInvalid}
          />
        </label>
        <label className="text-sm font-medium">
          Start time *
          <input
            type="time"
            value={form.startTime}
            onChange={(e) => update('startTime', e.target.value)}
            className="mt-1 w-full rounded-lg border p-2"
            disabled={disabled}
          />
        </label>
        <label className="text-sm font-medium">
          End time *
          <input
            type="time"
            value={form.endTime}
            onChange={(e) => update('endTime', e.target.value)}
            className="mt-1 w-full rounded-lg border p-2"
            disabled={disabled}
          />
        </label>
        <label className="text-sm font-medium">
          Volunteer quota *
          <input
            type="number"
            min={1}
            step={1}
            value={form.quota}
            onChange={(e) => update('quota', Number(e.target.value))}
            className="mt-1 w-full rounded-lg border p-2"
            disabled={disabled}
          />
        </label>
        <label className="flex items-center gap-2 self-end pb-2 text-sm">
          <input
            type="checkbox"
            checked={form.expRequired ?? false}
            onChange={(e) => update('expRequired', e.target.checked)}
            disabled={disabled}
          />
          Previous experience required
        </label>
      </div>
      <ShiftSkillsSelector
        selectedIds={form.skillIds ?? []}
        onChange={(skillIds) => update('skillIds', skillIds)}
        disabled={disabled}
      />

      <label className="block text-sm font-medium">
        Description
        <textarea
          rows={3}
          maxLength={1000}
          value={form.description ?? ''}
          onChange={(e) => update('description', e.target.value)}
          className="mt-1 w-full rounded-lg border p-2"
          disabled={disabled}
        />
      </label>

      {dateRangeInvalid && (
        <p className="text-sm text-amber-700">
          Set a valid Event start and end date before adding shifts.
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <ActionButton type="button" disabled={disabled || dateRangeInvalid} onClick={saveShift}>
        <Plus className="h-4 w-4" />
        {editingIndex === null ? 'Add Shift' : 'Save Shift'}
      </ActionButton>

      {editingIndex !== null && (
        <Button
          type="button"
          variant="link"
          size="sm"
          onClick={resetForm}
          className="ml-2 h-auto px-0 text-sm text-slate-500"
        >
          Cancel edit
        </Button>
      )}
    </section>
  );
}
