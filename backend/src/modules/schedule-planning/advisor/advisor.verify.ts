import type { PlanChange, PlanInput } from '../planning.types.js';
import { validateDecisions, type ExceptionAllowance } from '../validateDecisions.js';
import { buildEvidence } from './advisor.evidence.js';
import type { IssueCluster } from './advisor.clusters.js';
import type { AdvisorOutput, AdvisorStrategy, Violation } from './advisor.types.js';
import { advisorOutputSchema } from './advisor.schema.js';
import type { ExceptionSettings } from './advisor.nominate.js';
import { nominateExceptions } from './advisor.nominate.js';

export function verifyStrategy(
  planInput: PlanInput,
  baseChanges: PlanChange[],
  cluster: IssueCluster,
  settings: ExceptionSettings,
  strategy: AdvisorStrategy,
  mapping: Record<string, number>,
  output?: AdvisorOutput,
): { ok: boolean; violations: Violation[] } {
  const violations: Violation[] = [];
  const volunteers = new Set(Object.keys(mapping));
  const shiftNames = new Map(
    [...planInput.shifts].sort((a, b) => a.id - b.id).map((shift, i) => [`S${i + 1}`, shift.id]),
  );
  const volunteerByName = new Map(Object.entries(mapping));
  const evidence = new Map(buildEvidence(planInput).map((item) => [item.id, item]));
  const clusterShifts = new Set(cluster.shiftIds);
  const clusterVolunteers = new Set(cluster.volunteerIds);
  const pairs = new Set<string>();
  const exceptions = nominateExceptions(settings, planInput);
  const exceptionKeys = new Set(exceptions.map((s) => `${s.volunteerId}:${s.shiftId}`));
  const allowance: ExceptionAllowance[] = [];
  const changes: PlanChange[] = [...baseChanges];

  for (const action of strategy.actions) {
    const volunteerId = volunteerByName.get(action.volunteer);
    const shiftId = shiftNames.get(action.shift);
    if (!volunteers.has(action.volunteer) || volunteerId === undefined || shiftId === undefined) {
      violations.push({
        code: 'UNKNOWN_ID',
        strategyId: strategy.id,
        detail: 'Action uses an unknown volunteer or shift ID.',
      });
      continue;
    }
    const pair = `${volunteerId}:${shiftId}`;
    if ((action.basis ?? []).some((id) => !evidence.has(id)))
      violations.push({
        code: 'UNKNOWN_EVIDENCE',
        strategyId: strategy.id,
        detail: 'Action cites an unknown evidence ID.',
      });
    if (!clusterShifts.has(shiftId) || !clusterVolunteers.has(volunteerId))
      violations.push({
        code: 'OUTSIDE_CLUSTER',
        strategyId: strategy.id,
        detail: 'Action is outside the issue cluster.',
      });
    if (pairs.has(pair))
      violations.push({
        code: 'DUPLICATE_PAIR',
        strategyId: strategy.id,
        detail: 'A schedule pair appears more than once.',
      });
    pairs.add(pair);
    const schedule = planInput.schedules.find(
      (item) => item.volunteerId === volunteerId && item.shiftId === shiftId,
    );
    if (!schedule) {
      violations.push({
        code: 'UNKNOWN_SCHEDULE',
        strategyId: strategy.id,
        detail: 'Action does not target an existing schedule.',
      });
      continue;
    }
    const key = `${volunteerId}:${shiftId}`;
    if (action.type === 'CONFIRM_EXCEPTION' && (!settings.enabled || !exceptionKeys.has(key)))
      violations.push({
        code: 'EXCEPTION_NOT_NOMINATED',
        strategyId: strategy.id,
        detail: 'Exception is disabled or the schedule was not nominated.',
      });
    if (action.type === 'CONFIRM_EXCEPTION') {
      const ownEvidence = (action.basis ?? []).every(
        (id) => evidence.get(id)?.volunteer === action.volunteer,
      );
      if (!ownEvidence)
        violations.push({
          code: 'EVIDENCE_OWNERSHIP',
          strategyId: strategy.id,
          detail: 'Exception basis must cite evidence belonging to that volunteer.',
        });
      const shift = planInput.shifts.find((item) => item.id === shiftId)!;
      const volunteer = planInput.volunteers.find((item) => item.id === volunteerId)!;
      allowance.push({
        volunteerId,
        shiftId,
        waivedSkillIds: shift.requiredSkillIds.filter((id) => !volunteer.skillIds.includes(id)),
        waiveExperience: shift.expRequired && volunteer.attendedCount < 1,
      });
    }
    const target =
      action.type === 'CONFIRM' || action.type === 'CONFIRM_EXCEPTION'
        ? 'CONFIRMED'
        : action.type === 'WAITLIST'
          ? 'WAITLISTED'
          : 'CANCELLED';
    changes.push({
      volunteerId,
      shiftId,
      from: schedule.status,
      to: target,
      reasonCode: 'COORDINATOR_REVIEW',
    });
  }
  if (
    strategy.actions.filter((a) => a.type === 'CONFIRM_EXCEPTION').length > settings.maxExceptions
  )
    violations.push({
      code: 'EXCEPTION_LIMIT',
      strategyId: strategy.id,
      detail: 'Exception count exceeds the configured maximum.',
    });
  const validation = validateDecisions(planInput, changes, allowance);
  for (const item of validation.violations)
    violations.push({ code: item.code, strategyId: strategy.id, detail: item.facts.join('; ') });
  if (output) {
    const parsed = advisorOutputSchema.safeParse(output);
    if (!parsed.success || !parsed.data.strategies.some((item) => item.id === strategy.id))
      violations.push({
        code: 'INVALID_OUTPUT',
        strategyId: strategy.id,
        detail: 'Advisor output does not match the schema.',
      });
  }
  return { ok: violations.length === 0, violations };
}
