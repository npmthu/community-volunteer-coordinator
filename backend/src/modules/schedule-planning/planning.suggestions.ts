import {
  CoverageIssueType as Issue,
  UnresolvedReason as Reason,
  type CoverageIssue,
  type WaitlistSuggestion,
} from '../../generated/resolver-types.js';
import { overlaps } from '../shifts/shifts.time.js';
import type { PlanShift, PlanVolunteer, WaitlistCandidate } from './planning.types.js';

export const MIN_PER_SKILL = 1;
export const MIN_EXPERIENCED = 1;

interface Gap {
  type: Issue;
  detail: string;
  remaining: number;
  fix: string;
  matches: (person: PlanVolunteer) => boolean;
  noMatch: Reason;
}

export function coverageGaps(shift: PlanShift, active: PlanVolunteer[]): Gap[] {
  const missing = shift.quota - active.length;
  const gaps: Gap[] = [];
  if (missing > 0) {
    gaps.push({
      type: Issue.ShortStaff,
      detail: `${missing} more volunteer${missing === 1 ? '' : 's'} needed`,
      remaining: missing,
      fix: 'Fills one slot',
      matches: () => true,
      noMatch: Reason.NoCandidates,
    });
  }
  for (const skill of [...shift.requiredSkills].sort((a, b) => a.id - b.id)) {
    const matches = (person: PlanVolunteer) => person.skillIds.includes(skill.id);
    const remaining = MIN_PER_SKILL - active.filter(matches).length;
    if (remaining > 0)
      gaps.push({
        type: Issue.SkillGap,
        detail: skill.name,
        remaining,
        fix: `Covers ${skill.name}`,
        matches,
        noMatch: Reason.NoSkilledCandidate,
      });
  }
  const experienced = (person: PlanVolunteer) => person.attendedCount >= 1;
  const needed = MIN_EXPERIENCED - active.filter(experienced).length;
  if (shift.expRequired && needed > 0)
    gaps.push({
      type: Issue.NoExperience,
      detail: 'Prior attendance required',
      remaining: needed,
      fix: 'Adds experience',
      matches: experienced,
      noMatch: Reason.NoExperiencedCandidate,
    });
  return gaps;
}

export function suggestForShift(
  shift: PlanShift,
  openSlots: number,
  initial: Gap[],
  pool: WaitlistCandidate[],
  used: ReadonlySet<number>,
) {
  const gaps = initial.map((gap) => ({ ...gap }));
  const suggestions: WaitlistSuggestion[] = [];
  const selected = new Set(used);
  const waiting = pool.filter((person) => person.shiftId === shift.id && person.active);
  const available = waiting
    .filter((person) => !person.assignments.some((other) => overlaps(shift, other)))
    .sort((a, b) => a.waitlistedAt.getTime() - b.waitlistedAt.getTime() || a.id - b.id);

  while (suggestions.length < openSlots) {
    let best: WaitlistCandidate | undefined;
    let fixes: Gap[] = [];
    for (const person of available) {
      if (selected.has(person.id)) continue;
      const improves = gaps.filter((gap) => gap.remaining > 0 && gap.matches(person));
      if (improves.length > fixes.length) {
        best = person;
        fixes = improves;
      }
    }
    if (!best) break;
    selected.add(best.id);
    for (const gap of fixes) gap.remaining--;
    suggestions.push({
      volunteerId: best.id,
      volunteerName: best.fullName,
      waitlistedAt: best.waitlistedAt.toISOString(),
      fixes: fixes.map((gap) => gap.fix),
    });
  }

  function reason(gap: Gap) {
    if (!gap.remaining) return null;
    if (suggestions.length >= openSlots) return Reason.ShiftFull;
    if (!waiting.length) return Reason.NoCandidates;
    if (!waiting.some(gap.matches)) return gap.noMatch;
    if (!available.some(gap.matches)) return Reason.TimeOverlap;
    return Reason.AlreadySuggested;
  }

  const issues: CoverageIssue[] = gaps.map((gap) => ({
    type: gap.type,
    detail: gap.detail,
    resolvedBySuggestions: gap.remaining === 0,
    unresolvedReason: reason(gap),
  }));
  return { issues, suggestions };
}
