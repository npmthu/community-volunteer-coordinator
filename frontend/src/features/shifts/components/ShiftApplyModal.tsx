import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  useAvailableShiftsQuery,
  useCancelSignupMutation,
  useSignUpForShiftMutation,
} from '../../../generated/graphql';
import type { ShiftEventItem } from './ShiftEventCard';
import { ActionButton, Button } from '@/shared/components/button';

type ShiftApplyModalProps = {
  event: ShiftEventItem | null;
  volunteerId: number | null;
  signedUpShiftIds: Set<number>;
  onClose: () => void;
  onScheduleChanged: () => Promise<unknown> | void;
};

type FeedbackState = { type: 'success' | 'error'; message: string } | null;

function extractGraphQlReason(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const anyErr = err as {
    graphQLErrors?: Array<{ extensions?: { reason?: unknown } }>;
    cause?: { extensions?: { reason?: unknown } };
  };
  const fromGraphQl = anyErr.graphQLErrors?.[0]?.extensions?.reason;
  if (typeof fromGraphQl === 'string') return fromGraphQl;
  const fromCause = anyErr.cause?.extensions?.reason;
  if (typeof fromCause === 'string') return fromCause;
  return undefined;
}

function mapApplyError(err: unknown): string {
  const reason = extractGraphQlReason(err);
  if (reason === 'SHIFT_FULL') return 'Out of slots';
  if (reason === 'TIME_OVERLAP') return 'Conflicts with existing schedule';
  if (reason === 'MISSING_REQUIRED_SKILLS' || reason === 'SKILL_MISMATCH') {
    return 'You do not have the required skills for this shift.';
  }
  if (reason === 'EXPERIENCE_REQUIRED') {
    return 'This shift requires prior volunteer experience.';
  }

  const raw = err instanceof Error ? err.message : '';
  const lower = raw.toLowerCase();
  if (lower.includes('shift is full') || lower.includes('quota')) return 'Out of slots';
  if (lower.includes('overlap') || lower.includes('conflict')) {
    return 'Conflicts with existing schedule';
  }
  if (lower.includes('skill')) {
    return 'You do not have the required skills for this shift.';
  }
  if (lower.includes('experience')) {
    return 'This shift requires prior volunteer experience.';
  }
  return raw || 'Unable to apply for this shift.';
}

const CANCEL_CUTOFF_MESSAGE = 'Shifts cannot be cancelled within 24 hours of the shift start time.';

function mapCancelError(err: unknown): string {
  const reason = extractGraphQlReason(err);
  if (reason === 'HAS_ATTENDANCE') return 'Cannot cancel after attendance is recorded.';
  if (reason === 'TOO_LATE_TO_CANCEL') return CANCEL_CUTOFF_MESSAGE;

  const raw = err instanceof Error ? err.message : '';
  const lower = raw.toLowerCase();
  if (
    lower.includes('cancellation deadline') ||
    lower.includes('too_late_to_cancel') ||
    lower.includes('24 hours')
  ) {
    return CANCEL_CUTOFF_MESSAGE;
  }

  return raw || 'Unable to cancel this shift.';
}

export function ShiftApplyModal({
  event,
  volunteerId,
  signedUpShiftIds,
  onClose,
  onScheduleChanged,
}: ShiftApplyModalProps) {
  const [selectedShiftId, setSelectedShiftId] = useState<number | null>(null);
  const [notes, setNotes] = useState('');
  const [feedback, setFeedback] = useState<FeedbackState>(null);

  const eventId = event?.id ?? 0;
  const { data, loading, error, refetch } = useAvailableShiftsQuery({
    variables: { filter: { eventId } },
    skip: !event,
    fetchPolicy: 'network-only',
  });

  const [signUpForShift, { loading: applying }] = useSignUpForShiftMutation();
  const [cancelSignup, { loading: cancelling }] = useCancelSignupMutation();

  const shifts = useMemo(() => data?.availableShifts ?? [], [data?.availableShifts]);

  useEffect(() => {
    setFeedback(null);
    setNotes('');
    if (shifts.length > 0) {
      setSelectedShiftId((prev) =>
        prev && shifts.some((s) => s.id === prev) ? prev : shifts[0].id,
      );
    } else {
      setSelectedShiftId(null);
    }
  }, [event?.id, shifts]);

  const selectedShift = useMemo(
    () => shifts.find((s) => s.id === selectedShiftId) ?? null,
    [shifts, selectedShiftId],
  );
  const requiredSkills = selectedShift?.requiredSkills ?? [];

  const eligibilityMessage = useMemo(() => {
    if (!selectedShift) return '';
    const hasSkills = requiredSkills.length > 0;
    const needsExp = selectedShift.expRequired;

    if (hasSkills && needsExp) {
      return 'You do not meet the shift requirements yet. You need prior volunteer experience and at least one of the required skills for this shift.';
    }
    if (hasSkills) {
      return 'You do not have any of the required skills for this shift yet.';
    }
    if (needsExp) {
      return 'This shift requires prior volunteer experience.';
    }
    return 'You are currently not eligible to apply for this shift.';
  }, [selectedShift, requiredSkills.length]);

  if (!event) return null;

  const isSignedUp = selectedShift
    ? (selectedShift.viewerSignedUp ?? signedUpShiftIds.has(selectedShift.id))
    : false;
  const isFull = selectedShift ? selectedShift.slotsLeft <= 0 : true;
  const hasConflict = Boolean(selectedShift?.hasTimeConflict && !isSignedUp);
  const canApply = Boolean(selectedShift?.canApply && !isFull && !hasConflict);
  const busy = applying || cancelling;

  const notEligible = Boolean(
    volunteerId &&
    selectedShift &&
    !isSignedUp &&
    !isFull &&
    !hasConflict &&
    !selectedShift.canApply,
  );

  async function handleApply() {
    if (!selectedShift || !volunteerId || !canApply) return;
    setFeedback(null);
    try {
      await signUpForShift({
        variables: { shiftId: selectedShift.id },
      });
      await Promise.all([refetch(), onScheduleChanged()]);
      setFeedback({ type: 'success', message: 'You are in the list!' });
    } catch (err) {
      setFeedback({ type: 'error', message: mapApplyError(err) });
    }
  }

  async function handleCancel() {
    if (!selectedShift || !volunteerId) return;
    setFeedback(null);
    try {
      await cancelSignup({
        variables: {
          shiftId: selectedShift.id,
          note: notes.trim() || null,
        },
      });
      await Promise.all([refetch(), onScheduleChanged()]);
      setFeedback({ type: 'success', message: 'Shift registration cancelled.' });
    } catch (err) {
      setFeedback({ type: 'error', message: mapCancelError(err) });
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shift-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 text-[#243026] shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#E1EBDD] pb-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[#3D552C]">
              {event.category?.categoryName ?? 'Event'} · {shifts.length} shift
              {shifts.length === 1 ? '' : 's'}
            </span>
            <h2 id="shift-modal-title" className="mt-0.5 text-xl font-bold text-[#18251D]">
              {event.title}
            </h2>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="rounded-lg px-2.5 py-1 text-xs font-medium"
          >
            Close
          </Button>
        </div>

        <dl className="mt-3 grid grid-cols-1 gap-2 rounded-xl bg-[#F5F8F4] p-3 text-xs sm:grid-cols-2">
          <div>
            <dt className="font-semibold text-[#5A685D]">Location</dt>
            <dd className="text-[#243026]">{event.location || 'TBA'}</dd>
          </div>
          <div>
            <dt className="font-semibold text-[#5A685D]">Start Date</dt>
            <dd className="text-[#243026]">{event.startDate || 'TBA'}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="font-semibold text-[#5A685D]">Description</dt>
            <dd className="line-clamp-2 text-[#3F4E42]">
              {event.description || 'No additional event description provided.'}
            </dd>
          </div>
        </dl>

        <div className="mt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#5A685D]">
            Select a shift
          </h3>

          {loading && <p className="mt-2 text-xs text-[#5A685D]">Loading shifts...</p>}
          {error && <p className="mt-2 text-xs text-red-600">{error.message}</p>}

          {!loading && !error && shifts.length === 0 && (
            <p className="mt-2 text-xs text-[#5A685D]">No shifts available for this event.</p>
          )}

          <div className="mt-2 space-y-2">
            {shifts.map((shift) => {
              const joined = shift.viewerSignedUp ?? signedUpShiftIds.has(shift.id);
              const active = shift.id === selectedShiftId;
              const shiftFull = shift.slotsLeft <= 0;
              const shiftSkills = shift.requiredSkills ?? [];
              return (
                <button
                  key={shift.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setSelectedShiftId(shift.id);
                    setFeedback(null);
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                    active
                      ? 'border-[#273B2E] bg-[#EEF4EC]'
                      : 'border-[#DCE6D9] bg-white hover:bg-[#F7FAF6]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#18251D]">{shift.shiftName}</p>
                    <p className="text-xs text-[#5A685D]">
                      {shift.shiftDate} · {shift.startTime} – {shift.endTime}
                    </p>
                    {(shift.expRequired || shiftSkills.length > 0) && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {shift.expRequired && (
                          <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 ring-1 ring-inset ring-amber-200">
                            Exp. required
                          </span>
                        )}
                        {shiftSkills.map((skill) => (
                          <span
                            key={skill.id}
                            className="rounded-md bg-[#E1EBDD]/80 px-1.5 py-0.5 text-[10px] font-medium text-[#273B2E]"
                          >
                            {skill.name}
                          </span>
                        ))}
                      </div>
                    )}
                    {!joined && shift.hasTimeConflict && (
                      <p className="mt-0.5 text-[11px] font-medium text-amber-700">
                        Conflicts with existing schedule
                      </p>
                    )}
                  </div>
                  <div className="shrink-0 text-right text-xs">
                    <p className="font-semibold text-[#273B2E]">
                      {shiftFull ? 'Out of slots' : `${shift.slotsLeft} slots left`}
                    </p>
                    {joined && (
                      <span className="mt-0.5 inline-block rounded-full bg-[#3D552C] px-2 py-0.5 text-[10px] font-semibold text-white">
                        Applied
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {!isSignedUp && !notEligible && (
          <div className="mt-3">
            <label htmlFor="shift-note" className="block text-xs font-semibold text-[#3F4E42]">
              Notes (optional)
            </label>
            <input
              id="shift-note"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any availability note for the coordinator"
              className="mt-1 w-full rounded-xl border border-[#C9D8C5] px-3 py-1.5 text-sm outline-none focus:border-[#273B2E]"
            />
          </div>
        )}

        {notEligible && (
          <div
            role="note"
            className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900"
          >
            <p className="font-medium">{eligibilityMessage}</p>
            <Link
              to="/profile"
              onClick={onClose}
              className="mt-1 inline-block font-semibold text-[#273B2E] underline hover:text-[#18251D]"
            >
              Update your profile &amp; skills →
            </Link>
          </div>
        )}

        {feedback && (
          <div
            role="status"
            className={`mt-3 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
              feedback.type === 'success'
                ? 'border-[#B7CEB0] bg-[#EEF4EC] text-[#1F3A24]'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {feedback.message}
          </div>
        )}

        <div className="mt-4 flex items-center justify-end gap-2.5 border-t border-[#E1EBDD] pt-3">
          {!volunteerId ? (
            <p className="text-xs text-[#5A685D]">Sign in as a volunteer to apply for shifts.</p>
          ) : isSignedUp ? (
            <ActionButton
              type="button"
              disabled={busy}
              onClick={handleCancel}
              variant="destructive"
            >
              {cancelling ? 'Cancelling...' : 'Cancel registration'}
            </ActionButton>
          ) : (
            <ActionButton
              type="button"
              disabled={busy || !selectedShift || !canApply}
              onClick={handleApply}
              variant="default"
            >
              {applying
                ? 'Applying...'
                : isFull
                  ? 'Out of slots'
                  : hasConflict
                    ? 'Conflict'
                    : notEligible
                      ? 'Requirements not met'
                      : 'Apply'}
            </ActionButton>
          )}
        </div>
      </div>
    </div>
  );
}
