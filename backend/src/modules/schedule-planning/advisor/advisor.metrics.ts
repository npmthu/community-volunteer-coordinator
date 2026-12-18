import type { AdvisorStrategy } from './advisor.types.js';
import type { PlanInput } from '../planning.types.js';

export function computeStrategyMetrics(
  input: PlanInput,
  shiftIds: number[],
  strategy: AdvisorStrategy,
) {
  const status = new Map(input.schedules.map((s) => [`${s.volunteerId}:${s.shiftId}`, s.status]));
  const shiftIndex = new Map(input.shifts.map((s, i) => [`S${i + 1}`, s.id]));
  for (const action of strategy.actions) {
    const volunteerIndex = Number(action.volunteer.slice(1)) - 1;
    const volunteer = input.volunteers.slice().sort((a, b) => a.id - b.id)[volunteerIndex];
    const shiftId = shiftIndex.get(action.shift);
    if (!volunteer || shiftId === undefined) continue;
    status.set(
      `${volunteer.id}:${shiftId}`,
      action.type === 'CONFIRM' || action.type === 'CONFIRM_EXCEPTION'
        ? 'CONFIRMED'
        : action.type === 'WAITLIST'
          ? 'WAITLISTED'
          : 'CANCELLED',
    );
  }
  const shifts = input.shifts.filter((shift) => shiftIds.includes(shift.id));
  const total = shifts.reduce((n, shift) => n + shift.quota, 0);
  const filled = shifts.reduce(
    (n, shift) =>
      n +
      input.schedules.filter(
        (s) =>
          s.shiftId === shift.id && status.get(`${s.volunteerId}:${s.shiftId}`) === 'CONFIRMED',
      ).length,
    0,
  );
  const exceptions = strategy.actions.filter(
    (action) => action.type === 'CONFIRM_EXCEPTION',
  ).length;
  return {
    slotsFilled: filled,
    slotsTotal: total,
    unfilled: Math.max(0, total - filled),
    exceptions,
  };
}
export function finalRisk(
  modelRisk: 'LOW' | 'MEDIUM' | 'HIGH',
  exceptions: number,
): 'LOW' | 'MEDIUM' | 'HIGH' {
  return exceptions > 0 && modelRisk === 'LOW' ? 'MEDIUM' : modelRisk;
}
