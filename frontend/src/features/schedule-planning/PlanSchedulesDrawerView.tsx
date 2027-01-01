import type { PlanEventScheduleQuery } from '@/generated/graphql';
import { formatShiftDate } from '@/features/shifts/utils/dateTime';
import { Badge } from '@/shared/components/Badge';

type Plan = PlanEventScheduleQuery['planEventSchedule'];
type Props = {
  loading: boolean;
  error?: string;
  plan?: Plan;
};

export function PlanSchedulesDrawerView({ loading, error, plan }: Props) {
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
      <dl className="grid grid-cols-2 gap-3 rounded-xl bg-[#e5eae6] p-4 text-[#365b35] sm:grid-cols-4">
        {[
          ['Shifts', metrics.shiftsConsidered],
          ['Assigned', metrics.assigned],
          ['Open slots', metrics.openSlots],
          ['Flagged', metrics.flaggedAssignments],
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
          </p>
          {(shift.expRequired || shift.requiredSkills.length > 0) && (
            <p className="mt-2 text-sm text-slate-700">
              Requires{' '}
              {[...shift.requiredSkills, ...(shift.expRequired ? ['prior experience'] : [])].join(
                ', ',
              )}
            </p>
          )}
          {shift.warnings.length > 0 && (
            <ul className="mt-3 space-y-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-950">
              {shift.warnings.map((warning) => (
                <li key={warning.volunteerId}>
                  <strong>{warning.volunteerName}</strong>
                  <ul className="list-disc pl-5">
                    {warning.inactive && <li>Inactive account</li>}
                    {warning.missingSkills.length > 0 && (
                      <li>Missing {warning.missingSkills.join(', ')}</li>
                    )}
                    {warning.needsExperience && <li>No recorded experience</li>}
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
