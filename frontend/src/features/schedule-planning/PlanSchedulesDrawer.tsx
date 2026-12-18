import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react';
import { X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  type GetShiftsQuery,
  type PlanDecisionInput,
  useApplySchedulePlanMutation,
  useGetSchedulePlanningNamesQuery,
  usePlanEventScheduleQuery,
} from '@/generated/graphql';
import { Button } from '@/shared/components/Button';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { PlanSchedulesDrawerView } from './PlanSchedulesDrawerView';

type Shift = GetShiftsQuery['shifts'][number];

type Props = {
  open: boolean;
  eventId: number;
  shifts: Shift[];
  onClose: () => void;
  onApplied: () => void | Promise<void>;
};

function errorReason(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null || !('graphQLErrors' in error)) return undefined;
  const graphQLErrors = (
    error as { graphQLErrors?: Array<{ extensions?: Record<string, unknown> }> }
  ).graphQLErrors;
  const reason = graphQLErrors?.find((item) => item.extensions?.reason)?.extensions?.reason;
  return typeof reason === 'string' ? reason : undefined;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : 'The schedule plan could not be loaded.';
}

export function PlanSchedulesDrawer({ open, eventId, shifts, onClose, onApplied }: Props) {
  const {
    data: planData,
    loading: planLoading,
    error: planError,
    refetch: refetchPlan,
  } = usePlanEventScheduleQuery({
    variables: { eventId },
    skip: !open,
    fetchPolicy: 'network-only',
  });
  const {
    data: namesData,
    loading: namesLoading,
    refetch: refetchNames,
  } = useGetSchedulePlanningNamesQuery({
    variables: { eventId },
    skip: !open,
    fetchPolicy: 'cache-and-network',
  });
  const [applyPlan, { loading: applying }] = useApplySchedulePlanMutation();
  const [decisions, setDecisions] = useState<PlanDecisionInput[]>([]);
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [stale, setStale] = useState(false);
  const [applyError, setApplyError] = useState('');

  const plan = planData?.planEventSchedule;
  const eventSchedules = useMemo(() => namesData?.schedules ?? [], [namesData]);
  const scheduleByKey = useMemo(
    () =>
      new Map(
        eventSchedules.map((schedule) => [`${schedule.volunteerId}:${schedule.shiftId}`, schedule]),
      ),
    [eventSchedules],
  );
  const volunteerNameById = useMemo(() => {
    const names = new Map<number, string>();
    for (const schedule of eventSchedules) {
      if (schedule.volunteer?.fullName)
        names.set(schedule.volunteerId, schedule.volunteer.fullName);
    }
    return names;
  }, [eventSchedules]);

  useEffect(() => {
    if (!plan) return;
    setDecisions(
      plan.changes.map((change) => ({
        volunteerId: change.volunteerId,
        shiftId: change.shiftId,
        from: change.from,
        to: change.to,
      })),
    );
    setStale(false);
    setApplyError('');
  }, [plan]);

  function replaceDecision(next: PlanDecisionInput) {
    setDecisions((current) => [
      ...current.filter(
        (decision) =>
          decision.volunteerId !== next.volunteerId || decision.shiftId !== next.shiftId,
      ),
      next,
    ]);
  }

  function toggleDecision(change: NonNullable<typeof plan>['changes'][number], checked: boolean) {
    if (checked) {
      replaceDecision({
        volunteerId: change.volunteerId,
        shiftId: change.shiftId,
        from: change.from,
        to: change.to,
      });
    } else {
      setDecisions((current) =>
        current.filter(
          (decision) =>
            decision.volunteerId !== change.volunteerId || decision.shiftId !== change.shiftId,
        ),
      );
    }
  }

  async function refresh() {
    setStale(false);
    setApplyError('');
    await Promise.all([refetchPlan(), refetchNames()]);
  }

  async function confirmApply() {
    setApplyError('');
    try {
      await applyPlan({ variables: { eventId, decisions } });
      setConfirmationOpen(false);
      await onApplied();
    } catch (error) {
      if (['STALE_PLAN', 'PLAN_STALE'].includes(errorReason(error) ?? '')) {
        setStale(true);
      } else {
        setApplyError(errorText(error));
      }
      setConfirmationOpen(false);
    }
  }

  const state = stale
    ? 'stale'
    : planLoading && !plan
      ? 'loading'
      : planError && !plan
        ? 'error'
        : plan && plan.changes.length === 0 && plan.issues.length === 0
          ? 'empty'
          : 'data';

  return (
    <>
      <Dialog open={open} onClose={onClose} className="relative z-50">
        <div className="fixed inset-0 bg-slate-950/40" aria-hidden="true" />
        <div className="fixed inset-0 flex justify-end">
          <DialogPanel className="flex h-full w-full max-w-3xl flex-col bg-white shadow-2xl">
            <header className="flex items-start justify-between border-b border-slate-200 px-5 py-4 sm:px-7">
              <div>
                <DialogTitle className="text-xl font-bold text-slate-950">
                  Plan schedules
                </DialogTitle>
                <p className="mt-1 text-sm text-slate-500">
                  Review proposed confirmations and waitlist decisions.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close schedule planning"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </header>

            <main className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7">
              {applyError && (
                <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                  {applyError}
                </p>
              )}
              <PlanSchedulesDrawerView
                state={state}
                error={planError ? errorText(planError) : undefined}
                plan={plan}
                shifts={shifts}
                scheduleByKey={scheduleByKey}
                volunteerNameById={volunteerNameById}
                decisions={decisions}
                namesLoading={namesLoading}
                onRefresh={() => void refresh()}
                onToggle={toggleDecision}
                onManualDecision={replaceDecision}
              />
            </main>

            {state === 'data' && (
              <footer className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                <Button type="button" variant="outline" onClick={() => void refresh()}>
                  Refresh plan
                </Button>
                <Button
                  type="button"
                  disabled={decisions.length === 0 || applying}
                  onClick={() => setConfirmationOpen(true)}
                  aria-label={`Apply ${decisions.length} selected decisions`}
                >
                  Apply ({decisions.length})
                </Button>
              </footer>
            )}
          </DialogPanel>
        </div>
      </Dialog>

      <ConfirmDialog
        isOpen={confirmationOpen}
        onClose={() => setConfirmationOpen(false)}
        onConfirm={() => void confirmApply()}
        title="Apply schedule plan?"
        confirmLabel="Apply plan"
        pendingLabel="Applying…"
        isPending={applying}
      >
        <p>Apply {decisions.length} selected decisions?</p>
        <p className="mt-2">
          {decisions.filter((decision) => decision.to === 'CONFIRMED').length} confirmations,{' '}
          {decisions.filter((decision) => decision.to === 'WAITLISTED').length} waitlisted, and{' '}
          {decisions.filter((decision) => decision.to === 'CANCELLED').length} declines.
        </p>
      </ConfirmDialog>
    </>
  );
}
