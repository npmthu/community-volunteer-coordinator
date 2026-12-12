import { useState, type FormEvent } from 'react';
import {
  useCreateShiftMutation,
  useUpdateShiftMutation,
  type GetShiftsQuery,
} from '../../../generated/graphql';
import { Button } from '@/shared/components/Button';
import { Input } from '@/shared/components/Input';
import { Dialog } from '@/shared/components/Dialog';
import { getErrorMessage } from '../utils/shiftErrors';

export type Shift = GetShiftsQuery['shifts'][number];

type Props = {
  eventId: number;
  /** null = tạo mới */
  shift: Shift | null;
  onClose: () => void;
  onSaved: () => void;
};

const labelClass = 'mb-1.5 block text-sm font-medium text-slate-700';

function toForm(shift: Shift | null) {
  return {
    shiftName: shift?.shiftName ?? '',
    shiftDate: shift?.shiftDate ?? '',
    startTime: shift?.startTime.slice(0, 5) ?? '',
    endTime: shift?.endTime.slice(0, 5) ?? '',
    quota: String(shift?.quota ?? 1),
    description: shift?.description ?? '',
    expRequired: shift?.expRequired ?? false,
  };
}

type ShiftForm = ReturnType<typeof toForm>;

function validate(form: ShiftForm, signedUpCount: number) {
  const name = form.shiftName.trim();
  const quota = Number(form.quota);

  if (!name) return 'Please enter a shift name.';
  if (name.length > 100) return 'Shift name must not exceed 100 characters.';
  if (!form.shiftDate) return 'Please select a shift date.';
  if (!form.startTime || !form.endTime) return 'Please enter both start and end times.';
  if (form.endTime <= form.startTime) return 'End time must be later than start time.';
  if (!Number.isInteger(quota) || quota < 1) {
    return 'Quota must be a whole number greater than zero.';
  }
  if (quota < signedUpCount) {
    return `Quota cannot be lower than the ${signedUpCount} volunteers already signed up.`;
  }
  if (form.description.length > 1000) {
    return 'Description must not exceed 1000 characters.';
  }
  return '';
}

export function ShiftFormDialog({ eventId, shift, onClose, onSaved }: Props) {
  // Component được mount mới mỗi lần mở, nên state tự reset
  const [form, setForm] = useState(() => toForm(shift));
  const [formError, setFormError] = useState('');
  const [createShift, { loading: creating }] = useCreateShiftMutation();
  const [updateShift, { loading: updating }] = useUpdateShiftMutation();
  const isSaving = creating || updating;

  function updateForm<K extends keyof ShiftForm>(key: K, value: ShiftForm[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function handleClose() {
    if (!isSaving) onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    const message = validate(form, shift?.signedUpCount ?? 0);
    setFormError(message);
    if (message) return;

    const input = {
      shiftName: form.shiftName.trim(),
      shiftDate: form.shiftDate,
      startTime: form.startTime,
      endTime: form.endTime,
      quota: Number(form.quota),
      description: form.description.trim() || null,
      expRequired: form.expRequired,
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
    >
      <form onSubmit={handleSubmit} className="space-y-4">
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
        </div>

        <div>
          <label htmlFor="shift-date" className={labelClass}>
            Shift date *
          </label>
          <Input
            id="shift-date"
            required
            type="date"
            value={form.shiftDate}
            onChange={(e) => updateForm('shiftDate', e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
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
        </div>

        <div>
          <label htmlFor="shift-description" className={labelClass}>
            Description
          </label>
          <textarea
            id="shift-description"
            value={form.description}
            maxLength={1000}
            onChange={(e) => updateForm('description', e.target.value)}
            rows={3}
            placeholder="Describe the shift..."
            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          <p className="mt-1 text-right text-xs text-slate-400">{form.description.length}/1000</p>
        </div>

        <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 p-3 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={form.expRequired}
            onChange={(e) => updateForm('expRequired', e.target.checked)}
            className="size-4 accent-emerald-700"
          />
          Previous experience is required
        </label>

        {formError && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {formError}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={handleClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSaving}>
            {isSaving ? 'Saving...' : shift ? 'Save Changes' : 'Create Shift'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
