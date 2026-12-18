import { z } from 'zod';

const action = z
  .object({
    type: z.enum(['CONFIRM', 'CONFIRM_EXCEPTION', 'WAITLIST', 'DECLINE']),
    volunteer: z.string(),
    shift: z.string(),
    basis: z.array(z.string()).max(4).optional(),
    conditions: z.array(z.string().max(80)).max(3).optional(),
  })
  .strict();
export const advisorOutputSchema = z
  .object({
    strategies: z
      .array(
        z
          .object({
            id: z.string(),
            title: z.string().max(80),
            actions: z.array(action).max(40),
            tradeoffs: z.string().max(200),
            risk: z.enum(['LOW', 'MEDIUM', 'HIGH']),
          })
          .strict(),
      )
      .max(3),
    recommendedStrategyId: z.string().nullable(),
    rationale: z.string().max(300),
    noSolution: z.boolean(),
    needs: z.string().max(160).nullable(),
  })
  .strict();
export const advisorInputSchema = z
  .object({
    volunteers: z.array(z.object({ id: z.string() }).strict()),
    shifts: z.record(z.string(), z.unknown()),
    schedules: z.array(
      z
        .object({
          volunteer: z.string(),
          shift: z.string(),
          status: z.string(),
          appliedAt: z.string(),
        })
        .strict(),
    ),
    issues: z.array(
      z
        .object({
          type: z.string(),
          shifts: z.array(z.string()),
          volunteers: z.array(z.string()),
          facts: z.array(z.string()),
        })
        .strict(),
    ),
    evidence: z.array(
      z
        .object({
          id: z.string(),
          type: z.enum([
            'HOLDS_SKILL',
            'MISSING_SKILL',
            'ATTENDED_COUNT',
            'ATTENDED_CATEGORIES',
            'APPLIED_ORDER',
            'OTHER_APPLICATIONS',
            'CONFIRMED_IN_EVENT',
          ]),
          volunteer: z.string(),
          shift: z.string().optional(),
          text: z.string(),
        })
        .strict(),
    ),
    coordinatorPreference: z.string().max(300),
  })
  .strict();
