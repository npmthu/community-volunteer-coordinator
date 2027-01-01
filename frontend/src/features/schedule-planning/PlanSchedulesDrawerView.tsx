import type { PlanEventScheduleQuery, UnresolvedReason } from '@/generated/graphql';
import { formatShiftDate } from '@/features/shifts/utils/dateTime';
import { Button } from '@/shared/components/button';
import { Badge } from '@/shared/components/Badge';

type Plan = PlanEventScheduleQuery['planEventSchedule'];
type Issue = Plan['shifts'][number]['issues'][number];

const reasons: Record<UnresolvedReason, string> = {
  SHIFT_FULL: 'The shift is full.',
  NO_CANDIDATES: 'No active volunteers are waiting.',
  NO_SKILLED_CANDIDATE: 'No one waiting has this skill.',
  NO_EXPERIENCED_CANDIDATE: 'No one waiting has prior attendance.',
  TIME_OVERLAP: 'Matching volunteers have conflicting assignments.',
  ALREADY_SUGGESTED: 'All available matches are already suggested.',
};

function issueLabel(issue: Issue) {
  switch (issue.type) {
    case 'SHORT_STAFF':
      return `Short staff · ${issue.detail}`;
    case 'SKILL_GAP':
      return `Skill gap · ${issue.detail}`;
    case 'NO_EXPERIENCE':
      return 'No experienced volunteer';
  }
}

type Props = {
  promoting?: number | null;
  onPromote?: (shiftId: number, volunteerId: number) => void;

  loading: boolean;
  error?: string;
  plan?: Plan;
};

export function PlanSchedulesDrawerView({ loading, error, plan, promoting, onPromote }: Props) {
  if (loading) {
    return (
      <p role="status" className="text-slate-600">
        Loading schedule plan…
      </p>
    );
  }
  if (error || !plan) {
    return (
      <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">
        Unable to load schedule plan. {error}
      </p>
    );
  }
  if (!plan.shifts.length) {
    return <p className="text-slate-600">There are no upcoming shifts for this event.</p>;
  }

  const { metrics } = plan;
  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-3 rounded-xl bg-[#e5eae6] p-4 text-[#365b35] sm:grid-cols-3">
        {[
          ['Shifts', metrics.shiftsConsidered],
          ['Assigned', metrics.assigned],
          ['Open slots', metrics.openSlots],
          ['Flagged', metrics.flaggedAssignments],
          ['Open issues', metrics.openIssues],
          ['Suggestions', metrics.suggestions],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm">{label}</dt>
            <dd className="text-2xl font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      {plan.shifts.map((shift) => (
        <section key={shift.shiftId} className="rounded-xl border border-slate-200 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-slate-900">{shift.shiftName}</h3>
            <Badge variant={shift.openSlots ? 'warning' : 'success'}>
              {shift.openSlots ? `${shift.openSlots} open` : 'Full'}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {formatShiftDate(shift.shiftDate)} · {shift.startTime}–{shift.endTime} ·{' '}
            {shift.assigned} of {shift.quota} assigned
            {shift.activeAssigned !== shift.assigned && ` · ${shift.activeAssigned} active`}
          </p>
          {(shift.expRequired || shift.requiredSkills.length > 0) && (
            <p className="mt-2 text-sm text-slate-700">
              Requires{' '}
              {[...shift.requiredSkills, ...(shift.expRequired ? ['prior experience'] : [])].join(
                ', ',
              )}
            </p>
          )}
          {shift.issues.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {shift.issues.map((issue) => (
                <li key={issueLabel(issue)} className="max-w-full">
                  <Badge variant="warning" className="whitespace-normal">
                    {issueLabel(issue)}
                  </Badge>
                  {issue.resolvedBySuggestions && (
                    <p className="mt-1 text-xs text-slate-600">Covered if promoted</p>
                  )}
                  {issue.unresolvedReason && (
                    <p className="mt-1 text-xs text-amber-900">
                      Unresolved · {reasons[issue.unresolvedReason]}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
          {shift.suggestions.length > 0 && (
            <div className="mt-4 rounded-lg bg-[#f3f7f1] p-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-[#365b35]">
                Waitlist suggestions
              </h4>
              <ul className="divide-y divide-[#dbe6d7]">
                {shift.suggestions.map((person) => (
                  <li
                    key={person.volunteerId}
                    className="flex flex-wrap items-center justify-between gap-2 py-2 last:pb-0"
                  >
                    <div className="min-w-0 flex-1 text-sm">
                      <strong className="break-words">{person.volunteerName}</strong>
                      <p className="text-slate-600">{person.fixes.join(' · ')}</p>
                    </div>
                    <Button
                      size="sm"
                      disabled={!onPromote || promoting != null}
                      aria-label={`Promote ${person.volunteerName} to ${shift.shiftName}`}
                      onClick={() => onPromote?.(shift.shiftId, person.volunteerId)}
                    >
                      {promoting === person.volunteerId ? 'Promoting…' : 'Promote'}
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {shift.warnings.length > 0 && (
            <ul className="mt-3 space-y-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-950">
              {shift.warnings.map((warning) => (
                <li key={warning.volunteerId}>
                  <strong>{warning.volunteerName}</strong>
                  <ul className="list-disc pl-5">
                    {warning.inactive && <li>Inactive account</li>}
                    {warning.hasTimeConflict && <li>Overlaps another assigned shift</li>}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
