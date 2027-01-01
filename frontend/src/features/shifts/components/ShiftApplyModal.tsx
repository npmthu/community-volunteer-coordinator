import { useState } from 'react';
import { Link } from 'react-router-dom';
import { requiredSkillMessage, scheduleError } from '@/features/schedules/scheduleError';
import {
  useAvailableShiftsQuery,
  useCancelSignupMutation,
  useJoinEventWaitlistMutation,
  useLeaveEventWaitlistMutation,
  useJoinShiftWaitlistMutation,
  useLeaveShiftWaitlistMutation,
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

  const [joinEvent] = useJoinEventWaitlistMutation();
  const [leaveEvent] = useLeaveEventWaitlistMutation();
  const [joinShift] = useJoinShiftWaitlistMutation();
  const [leaveShift] = useLeaveShiftWaitlistMutation();
  const [waiting, setWaiting] = useState(false);
  const shifts = data?.availableShifts ?? [];
  if (!event) return null;

  const selectedShift = shifts.find((s) => s.id === selectedShiftId) ?? shifts[0] ?? null;
  const isSignedUp = selectedShift
    ? (selectedShift.viewerSignedUp ?? signedUpShiftIds.has(selectedShift.id))
    : false;
  const isFull = selectedShift ? selectedShift.slotsLeft <= 0 : true;
  const hasConflict = Boolean(selectedShift?.hasTimeConflict && !isSignedUp);
  const canApply = Boolean(selectedShift?.canApply && !isFull && !hasConflict);
  const busy = applying || cancelling || waiting || loading;
  const waitlisted = selectedShift?.viewerWaitlisted;
  const canJoin = selectedShift?.canJoinWaitlist && !canApply && !waitlisted;

  async function changeWaitlist(change: () => Promise<string>) {
    if (busy || !volunteerId) return;
    setFeedback(null);
    setWaiting(true);
    try {
      const message = await change();
      await Promise.all([refetch(), onScheduleChanged()]);
      setFeedback({ type: 'success', message });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: scheduleError(err, 'Unable to update your waitlist.'),
      });
    } finally {
      setWaiting(false);
    }
  }

  const canJoinEvent = shifts.some((shift) => shift.canJoinWaitlist);
  const canLeaveEvent = shifts.some((shift) => shift.viewerWaitlisted);

  function toggleEventWaitlist(join: boolean) {
    return changeWaitlist(async () => {
      const variables = { eventId };
      const rows = join
        ? (await joinEvent({ variables })).data?.joinEventWaitlist
        : (await leaveEvent({ variables })).data?.leaveEventWaitlist;
      if (!rows?.length) return 'No waitlists changed.';
      return `${join ? 'Joined' : 'Left'} ${rows.length} shift waitlist${rows.length === 1 ? '' : 's'}.`;
    });
  }

  function toggleShiftWaitlist() {
    if (!selectedShift) return;
    const variables = { shiftId: selectedShift.id };
    return changeWaitlist(async () => {
      if (waitlisted) {
        await leaveShift({ variables });
        return 'You left the shift waitlist.';
      }
      await joinShift({ variables });
      return 'You joined the shift waitlist.';
    });
  }

  const notEligible = Boolean(
    volunteerId &&
    selectedShift &&
    !isSignedUp &&
    !isFull &&
    !hasConflict &&
    !selectedShift.canApply,
  );

  const eligibilityMessage = selectedShift?.requiredSkills.length
    ? requiredSkillMessage
    : 'You are currently not eligible to apply for this shift.';

  async function handleApply() {
    if (!selectedShift || !volunteerId || !canApply) return;
    setFeedback(null);
    try {
      await signUpForShift({
        variables: { shiftId: selectedShift.id },
      });
      setNotes('');
      await Promise.all([refetch(), onScheduleChanged()]);
      setFeedback({ type: 'success', message: 'You are in the list!' });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: scheduleError(err, 'Unable to apply for this shift.'),
      });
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
      setNotes('');
      await Promise.all([refetch(), onScheduleChanged()]);
      setFeedback({ type: 'success', message: 'Shift registration cancelled.' });
    } catch (err) {
      setFeedback({ type: 'error', message: scheduleError(err, 'Unable to cancel this shift.') });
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

        {volunteerId && (canJoinEvent || canLeaveEvent) && (
          <section className="mt-3 rounded-xl border border-[#C9D8C5] p-3">
            <p className="text-xs leading-relaxed text-[#3F4E42]">
              Join every upcoming shift waitlist that fits your schedule. A coordinator can then
              assign you to a shift. Leaving waitlists keeps your confirmed shifts.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {canJoinEvent && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => toggleEventWaitlist(true)}
                >
                  Join waitlist for any shift
                </Button>
              )}
              {canLeaveEvent && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => toggleEventWaitlist(false)}
                >
                  Leave all event waitlists
                </Button>
              )}
            </div>
          </section>
        )}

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
              const active = shift.id === selectedShift?.id;
              const shiftFull = shift.slotsLeft <= 0;
              const shiftSkills = shift.requiredSkills ?? [];
              return (
                <button
                  key={shift.id}
                  type="button"
                  disabled={busy}
                  aria-pressed={active}
                  onClick={() => {
                    if (!active) setNotes('');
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
                    {shift.viewerWaitlisted && (
                      <span className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-900">
                        Waitlisted
                      </span>
                    )}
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

        {!isSignedUp && canApply && (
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

        <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5 border-t border-[#E1EBDD] pt-3">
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
            <>
              {(waitlisted || canJoin) && (
                <ActionButton
                  variant={waitlisted ? 'outline' : 'default'}
                  disabled={busy}
                  onClick={toggleShiftWaitlist}
                >
                  {waitlisted ? 'Leave waitlist' : 'Join waitlist'}
                </ActionButton>
              )}
              {(canApply || (!waitlisted && !canJoin)) && (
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
            </>
          )}
        </div>
      </div>
    </div>
  );
}
