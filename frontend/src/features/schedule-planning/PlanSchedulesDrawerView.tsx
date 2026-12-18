import type {
  GetSchedulePlanningNamesQuery,
  GetShiftsQuery,
  PlanDecisionInput,
  PlanEventScheduleQuery,
  ScheduleStatus,
} from '@/generated/graphql';
import { Button } from '@/shared/components/Button';
import { Checkbox } from '@/shared/components/Checkbox';

function statusLabel(status: ScheduleStatus) {
  if (status === 'PENDING') return 'Pending review';
  if (status === 'WAITLISTED') return 'Waitlisted';
  if (status === 'CONFIRMED') return 'Confirmed';
  return 'Cancelled';
}

function reasonText(reasonCode: string) {
  switch (reasonCode) {
    case 'FIRST_COME':
      return 'Eligible application received first.';
    case 'SHIFT_FULL':
      return 'No confirmed slots remain.';
    case 'OVERLAP_WITH_CONFIRMED':
      return 'Overlaps another confirmed shift.';
    case 'PROMOTED_FROM_WAITLIST':
      return 'Promoted from the waitlist into an available slot.';
    case 'COORDINATOR_REVIEW':
      return 'Selected by coordinator review.';
    default:
      return reasonCode;
  }
}

function applicationStatusClass(status: ScheduleStatus) {
  if (status === 'CONFIRMED') return 'bg-emerald-100 text-emerald-800';
  if (status === 'WAITLISTED') return 'bg-sky-100 text-sky-800';
  if (status === 'CANCELLED') return 'bg-slate-200 text-slate-700';
  return 'bg-amber-100 text-amber-800';
}

type Plan = NonNullable<PlanEventScheduleQuery['planEventSchedule']>;
type Change = Plan['changes'][number];
type PlanningSchedule = GetSchedulePlanningNamesQuery['schedules'][number];
type Shift = GetShiftsQuery['shifts'][number];

type Props = {
  state: 'loading' | 'empty' | 'error' | 'stale' | 'data';
  error?: string;
  plan?: Plan;
  shifts: Shift[];
  scheduleByKey: ReadonlyMap<string, PlanningSchedule>;
  volunteerNameById: ReadonlyMap<number, string>;
  decisions: PlanDecisionInput[];
  namesLoading: boolean;
  onRefresh: () => void;
  onToggle: (change: Change, checked: boolean) => void;
  onManualDecision: (decision: PlanDecisionInput) => void;
};

function formattedDate(date: string) {
  const parsed = new Date(`${date}T00:00:00`);
  return Number.isNaN(parsed.getTime())
    ? date
    : new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(parsed);
}

function changeKey(change: { volunteerId: number; shiftId: number }) {
  return `${change.volunteerId}:${change.shiftId}`;
}

function issueFacts(issue: Plan['issues'][number], shifts: Shift[]): string[] {
  if (issue.type === 'SHORTAGE') {
    const confirmed = Number(
      issue.facts.find((fact) => fact.startsWith('confirmed='))?.split('=')[1],
    );
    const quota = Number(issue.facts.find((fact) => fact.startsWith('quota='))?.split('=')[1]);
    const remaining = quota - confirmed;
    const skillNames = [
      ...new Set(
        issue.shiftIds.flatMap(
          (shiftId) =>
            shifts
              .find((shift) => shift.id === shiftId)
              ?.requiredSkills.map((skill) => skill.name) ?? [],
        ),
      ),
    ];
    if (Number.isFinite(remaining) && remaining > 0) {
      return [
        `Needs ${remaining} more volunteers${skillNames.length ? ` with ${skillNames.join(', ')}` : ''}.`,
      ];
    }
  }

  if (issue.type === 'INELIGIBLE') {
    const requiredSkills = issue.shiftIds.flatMap(
      (shiftId) => shifts.find((shift) => shift.id === shiftId)?.requiredSkills ?? [],
    );
    return issue.facts.map((fact) => {
      if (!fact.startsWith('missing skills: ')) return fact;
      const skillIds = fact
        .slice('missing skills: '.length)
        .split(',')
        .map((id) => Number(id.trim()));
      const names = skillIds
        .map((id) => requiredSkills.find((skill) => skill.id === id)?.name)
        .filter((name): name is string => Boolean(name));
      return names.length ? `Missing skills: ${names.join(', ')}` : fact;
    });
  }

  return issue.facts;
}

function StatusChip({ status }: { status: ScheduleStatus }) {
  return (
    <span
      className={`rounded-full px-2 py-1 text-xs font-semibold ${applicationStatusClass(status)}`}
    >
      {statusLabel(status)}
    </span>
  );
}

export function PlanSchedulesDrawerView({
  state,
  error,
  plan,
  shifts,
  scheduleByKey,
  volunteerNameById,
  decisions,
  namesLoading,
  onRefresh,
  onToggle,
  onManualDecision,
}: Props) {
  if (state === 'loading') {
    return (
      <div role="status" aria-label="Loading schedule plan" className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-20 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
        <div className="h-28 animate-pulse rounded-xl bg-slate-100" />
        <div className="h-28 animate-pulse rounded-xl bg-slate-100" />
      </div>
    );
  }

  if (state === 'empty') {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center">
        <h2 className="font-semibold text-slate-900">Nothing to plan</h2>
        <p className="mt-1 text-sm text-slate-500">There are no pending changes or issues.</p>
      </div>
    );
  }

  if (state === 'error') {
    return (
      <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5">
        <h2 className="font-semibold text-red-900">Unable to load schedule plan</h2>
        <p className="mt-1 text-sm text-red-800">{error || 'Please try again.'}</p>
        <Button type="button" variant="outline" className="mt-4" onClick={onRefresh}>
          Retry
        </Button>
      </div>
    );
  }

  if (state === 'stale') {
    return (
      <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-5">
        <h2 className="font-semibold text-amber-950">Plan is out of date. Refresh.</h2>
        <p className="mt-1 text-sm text-amber-900">
          Applications or shift details changed since this plan was loaded.
        </p>
        <Button type="button" className="mt-4" onClick={onRefresh}>
          Refresh plan
        </Button>
      </div>
    );
  }

  if (!plan) return null;

  const changesByShift = new Map<number, Change[]>();
  for (const change of plan.changes) {
    const rows = changesByShift.get(change.shiftId) ?? [];
    rows.push(change);
    changesByShift.set(change.shiftId, rows);
  }
  const shiftsById = new Map(shifts.map((shift) => [shift.id, shift]));

  return (
    <div className="space-y-7">
      <section
        aria-label="Plan summary"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
      >
        <MetricCard label="Shifts" value={plan.metrics.shiftsConsidered} />
        <MetricCard label="To confirm" value={plan.metrics.confirmed} />
        <MetricCard label="To waitlist" value={plan.metrics.waitlisted} />
        <MetricCard label="Undecided" value={plan.metrics.undecided} />
        <MetricCard label="Issues" value={plan.metrics.issues} />
      </section>

      {plan.changes.length > 0 && (
        <section aria-labelledby="proposed-changes-heading">
          <h2 id="proposed-changes-heading" className="mb-3 text-lg font-semibold text-slate-950">
            Proposed changes
          </h2>
          <div className="space-y-4">
            {[...changesByShift.entries()].map(([shiftId, changes]) => {
              const shift = shiftsById.get(shiftId);
              const confirmedAfter =
                (shift?.signedUpCount ?? 0) +
                decisions.filter(
                  (decision) => decision.shiftId === shiftId && decision.to === 'CONFIRMED',
                ).length;
              return (
                <section
                  key={shiftId}
                  className="overflow-hidden rounded-xl border border-slate-200"
                >
                  <header className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-4 py-3">
                    <div>
                      <h3 className="font-semibold text-slate-900">
                        {shift?.shiftName ?? `Shift #${shiftId}`}
                      </h3>
                      {shift && (
                        <p className="text-xs text-slate-500">
                          {formattedDate(shift.shiftDate)} · {shift.startTime.slice(0, 5)}–
                          {shift.endTime.slice(0, 5)}
                        </p>
                      )}
                    </div>
                    <span className="text-sm font-semibold text-slate-700">
                      {confirmedAfter} confirmed after / {shift?.quota ?? '—'}
                    </span>
                  </header>
                  <ul className="divide-y divide-slate-100">
                    {changes.map((change) => {
                      const selected = decisions.some(
                        (decision) =>
                          changeKey(decision) === changeKey(change) && decision.to === change.to,
                      );
                      return (
                        <li key={changeKey(change)} className="flex gap-3 px-4 py-4">
                          <Checkbox
                            checked={selected}
                            onChange={(event) => onToggle(change, event.currentTarget.checked)}
                            aria-label={`Select ${volunteerNameById.get(change.volunteerId) ?? `volunteer ${change.volunteerId}`} ${change.to.toLowerCase()} decision`}
                            className="mt-0.5"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium text-slate-900">
                              {volunteerNameById.get(change.volunteerId) ??
                                (namesLoading
                                  ? 'Loading volunteer…'
                                  : `Volunteer #${change.volunteerId}`)}
                            </p>
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <StatusChip status={change.from} />
                              <span aria-hidden="true" className="text-slate-400">
                                →
                              </span>
                              <StatusChip status={change.to} />
                            </div>
                            <p className="mt-2 text-sm text-slate-600">
                              {reasonText(change.reasonCode)}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
        </section>
      )}

      {plan.issues.length > 0 && (
        <section aria-labelledby="needs-decision-heading">
          <h2 id="needs-decision-heading" className="mb-3 text-lg font-semibold text-slate-950">
            Needs your decision
          </h2>
          <div className="space-y-3">
            {plan.issues.map((issue, index) => {
              const targetShiftIds = new Set(issue.shiftIds);
              const issueVolunteers = new Set(issue.volunteerIds);
              const applicants =
                issue.type === 'SHORTAGE'
                  ? []
                  : [...scheduleByKey.values()].filter(
                      (schedule) =>
                        schedule.shift &&
                        targetShiftIds.has(schedule.shift.id) &&
                        (issueVolunteers.size === 0 || issueVolunteers.has(schedule.volunteerId)) &&
                        (schedule.status === 'PENDING' || schedule.status === 'WAITLISTED'),
                    );
              return (
                <article
                  key={`${issue.type}-${issue.shiftIds.join('-')}-${index}`}
                  className="rounded-xl border border-amber-200 bg-amber-50/50 p-4"
                >
                  <h3 className="font-semibold text-slate-900">
                    {issue.type.replaceAll('_', ' ')}
                  </h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                    {issueFacts(issue, shifts).map((fact) => (
                      <li key={fact}>{fact}</li>
                    ))}
                  </ul>
                  {applicants.length > 0 ? (
                    <ul className="mt-4 space-y-3">
                      {applicants.map((schedule) => (
                        <li
                          key={changeKey(schedule)}
                          className="flex flex-col gap-2 border-t border-amber-100 pt-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-900">
                              {volunteerNameById.get(schedule.volunteerId) ??
                                `Volunteer #${schedule.volunteerId}`}
                            </p>
                            <p className="text-xs text-slate-600">
                              {schedule.shift?.shiftName ?? `Shift #${schedule.shiftId}`} ·{' '}
                              {statusLabel(schedule.status)}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {(['CONFIRMED', 'WAITLISTED', 'CANCELLED'] as const).map((to) => (
                              <Button
                                key={to}
                                type="button"
                                size="sm"
                                variant={to === 'CANCELLED' ? 'outline' : 'secondary'}
                                disabled={schedule.status === to}
                                onClick={() =>
                                  onManualDecision({
                                    volunteerId: schedule.volunteerId,
                                    shiftId: schedule.shiftId,
                                    from: schedule.status,
                                    to,
                                  })
                                }
                              >
                                {to === 'CANCELLED'
                                  ? 'Decline'
                                  : to === 'CONFIRMED'
                                    ? 'Confirm'
                                    : 'Waitlist'}
                              </Button>
                            ))}
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-sm text-slate-600">
                      No active applicants for this issue.
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-950">{value}</p>
    </div>
  );
}
