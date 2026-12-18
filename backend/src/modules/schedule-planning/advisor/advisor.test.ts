import { describe, expect, it } from 'vitest';
import { clusterIssues } from './advisor.clusters.js';
import { buildEvidence, mapAdvisorInput, pseudonymize } from './advisor.evidence.js';
import { nominateExceptions } from './advisor.nominate.js';
import { advisorOutputSchema } from './advisor.schema.js';
import { verifyStrategy } from './advisor.verify.js';
import type { PlanInput } from '../planning.types.js';

const now = new Date('2026-12-01T00:00:00.000Z');
const input: PlanInput = {
  now,
  shifts: [
    {
      id: 10,
      eventId: 1,
      startsAt: new Date('2027-01-01T09:00:00Z'),
      endsAt: new Date('2027-01-01T10:00:00Z'),
      quota: 1,
      requiredSkillIds: [3],
      expRequired: false,
    },
  ],
  volunteers: [{ id: 7, active: true, skillIds: [], attendedCount: 1 }],
  schedules: [
    { volunteerId: 7, shiftId: 10, status: 'PENDING', appliedAt: new Date('2026-11-01T00:00:00Z') },
  ],
  externalConfirmed: [],
};

describe('advisor core', () => {
  it('clusters issues by shared volunteers and adds their other applied shifts', () => {
    const clustered = clusterIssues(input, [
      { type: 'INELIGIBLE', shiftIds: [10], volunteerIds: [7], facts: [] },
      { type: 'SHORTAGE', shiftIds: [11], volunteerIds: [7], facts: [] },
    ]);
    expect(clustered).toHaveLength(1);
    expect(clustered[0].shiftIds).toEqual([10, 11]);
  });

  it('uses a strict pseudonymized allow-list and excludes identifying fields', () => {
    const result = mapAdvisorInput(input, [], 'please prioritize this application');
    expect(Object.keys(result).sort()).toEqual([
      'coordinatorPreference',
      'evidence',
      'issues',
      'schedules',
      'shifts',
      'volunteers',
    ]);
    expect(Object.keys(result.volunteers[0])).toEqual(['id']);
    const serialized = JSON.stringify(result);
    for (const pii of ['fullName', 'email', 'phone', 'gender', 'dateOfBirth', 'location', 'notes'])
      expect(serialized).not.toContain(pii);
    expect(Object.keys(pseudonymize(input).mapping)).toEqual(['V1']);
    expect(
      buildEvidence(input).every((item) =>
        [
          'HOLDS_SKILL',
          'MISSING_SKILL',
          'ATTENDED_COUNT',
          'ATTENDED_CATEGORIES',
          'APPLIED_ORDER',
          'OTHER_APPLICATIONS',
          'CONFIRMED_IN_EVENT',
        ].includes(item.type),
      ),
    ).toBe(true);
  });

  it('keeps application order independent of extra confirmed-schedule evidence', () => {
    const schedules = [
      {
        volunteerId: 7,
        shiftId: 10,
        status: 'CONFIRMED' as const,
        appliedAt: new Date('2026-10-01T00:00:00Z'),
      },
      {
        volunteerId: 7,
        shiftId: 11,
        status: 'PENDING' as const,
        appliedAt: new Date('2026-10-02T00:00:00Z'),
      },
    ];
    const evidence = buildEvidence({ ...input, schedules });
    const orders = evidence
      .filter((item) => item.type === 'APPLIED_ORDER')
      .map((item) => item.text);
    expect(orders).toEqual(['Application order 1.', 'Application order 2.']);
  });

  it('nominates only enabled, active schedules within waiver settings', () => {
    expect(
      nominateExceptions(
        { enabled: false, waivableSkillIds: [3], maxExceptions: 2, waiveExperience: false },
        input,
      ),
    ).toEqual([]);
    expect(
      nominateExceptions(
        { enabled: true, waivableSkillIds: [3], maxExceptions: 2, waiveExperience: false },
        input,
      ),
    ).toEqual([input.schedules[0]]);
    expect(
      nominateExceptions(
        { enabled: true, waivableSkillIds: [], maxExceptions: 2, waiveExperience: false },
        input,
      ),
    ).toEqual([]);
  });

  it('enforces output length and action caps', () => {
    const valid = {
      strategies: [{ id: 'a', title: 'Plan', actions: [], tradeoffs: '', risk: 'LOW' }],
      recommendedStrategyId: 'a',
      rationale: '',
      noSolution: false,
      needs: null,
    };
    expect(advisorOutputSchema.safeParse(valid).success).toBe(true);
    expect(advisorOutputSchema.safeParse({ ...valid, rationale: 'x'.repeat(301) }).success).toBe(
      false,
    );
    expect(advisorOutputSchema.safeParse({ ...valid, extra: 'no' }).success).toBe(false);
  });

  it('rejects hostile recommendations such as an unapproved exception and oversized rationale', () => {
    const cluster = { id: 'C10-7', issues: [], shiftIds: [10], volunteerIds: [7] };
    const mapping = { V1: 7 };
    const strategy = {
      id: 'bad',
      title: 'Bad',
      tradeoffs: '',
      risk: 'LOW' as const,
      actions: [
        { type: 'CONFIRM_EXCEPTION' as const, volunteer: 'V1', shift: 'S1', basis: ['E999'] },
      ],
    };
    const result = verifyStrategy(
      input,
      [],
      cluster,
      { enabled: false, waivableSkillIds: [3], maxExceptions: 0, waiveExperience: false },
      strategy,
      mapping,
    );
    expect(result.ok).toBe(false);
    expect(result.violations.map((item) => item.code)).toEqual(
      expect.arrayContaining(['UNKNOWN_EVIDENCE', 'EXCEPTION_NOT_NOMINATED', 'EVIDENCE_OWNERSHIP']),
    );
  });
});
