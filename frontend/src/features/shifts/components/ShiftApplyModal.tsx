import { useEffect, useMemo, useState } from 'react';
import {
  useAvailableShiftsQuery,
  useCancelSignupMutation,
  useSignUpForShiftMutation,
} from '../../../generated/graphql';
import type { ShiftEventItem } from './ShiftEventCard';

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

  const raw = err instanceof Error ? err.message : '';
  const lower = raw.toLowerCase();
  if (lower.includes('shift is full') || lower.includes('quota')) return 'Out of slots';
  if (lower.includes('overlap') || lower.includes('conflict')) {
    return 'Conflicts with existing schedule';
  }
  return raw || 'Unable to apply for this shift.';
}

function mapCancelError(err: unknown): string {
  const reason = extractGraphQlReason(err);
  if (reason === 'HAS_ATTENDANCE') return 'Cannot cancel after attendance is recorded.';
  return err instanceof Error ? err.message : 'Unable to cancel this shift.';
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

  if (!event) return null;

  const selectedShift = shifts.find((s) => s.id === selectedShiftId) ?? null;
  const isSignedUp = selectedShift
    ? (selectedShift.viewerSignedUp ?? signedUpShiftIds.has(selectedShift.id))
    : false;
  const isFull = selectedShift ? selectedShift.slotsLeft <= 0 : true;
  const hasConflict = Boolean(selectedShift?.hasTimeConflict && !isSignedUp);
  const canApply = Boolean(selectedShift?.canApply && !isFull && !hasConflict);
  const busy = applying || cancelling;

  const requirementLabel = selectedShift?.expRequired
    ? 'Prior volunteer experience required'
    : 'No prior experience required';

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
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#C9D8C5] px-2.5 py-1 text-xs font-medium hover:bg-[#F3F7F1]"
          >
            Close
          </button>
        </div>

        <dl className="mt-3 grid grid-cols-1 gap-1.5 rounded-xl bg-[#F5F8F4] p-3 text-xs sm:grid-cols-2">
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
          <div className="sm:col-span-2">
            <dt className="font-semibold text-[#5A685D]">Requirement</dt>
            <dd className="text-[#3F4E42]">{requirementLabel}</dd>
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
              return (
                <button
                  key={shift.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setSelectedShiftId(shift.id);
                    setFeedback(null);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                    active
                      ? 'border-[#273B2E] bg-[#EEF4EC]'
                      : 'border-[#DCE6D9] bg-white hover:bg-[#F7FAF6]'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-[#18251D]">{shift.shiftName}</p>
                    <p className="text-xs text-[#5A685D]">
                      {shift.shiftDate} · {shift.startTime} – {shift.endTime}
                    </p>
                    {!joined && shift.hasTimeConflict && (
                      <p className="mt-0.5 text-[11px] font-medium text-amber-700">
                        Conflicts with existing schedule
                      </p>
                    )}
                  </div>
                  <div className="text-right text-xs">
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

        {!isSignedUp && (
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
            <button
              type="button"
              disabled={busy}
              onClick={handleCancel}
              className="rounded-xl bg-red-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
            >
              {cancelling ? 'Cancelling...' : 'Cancel registration'}
            </button>
          ) : (
            <button
              type="button"
              disabled={busy || !selectedShift || !canApply}
              onClick={handleApply}
              className="rounded-xl bg-[#273B2E] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#18251D] disabled:opacity-50"
            >
              {applying
                ? 'Applying...'
                : isFull
                  ? 'Out of slots'
                  : hasConflict
                    ? 'Conflict'
                    : 'Apply'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
