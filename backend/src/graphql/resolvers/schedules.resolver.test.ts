import { readFileSync } from 'node:fs';
import { buildSchema, graphql } from 'graphql';
import { describe, expect, it } from 'vitest';
import { schedulesResolver } from './schedules.resolver.js';

const scheduleSchema = readFileSync(
  new URL('../schema/schedules.graphql', import.meta.url),
  'utf8',
);
const schema = buildSchema(
  `enum UserRole { COORDINATOR VOLUNTEER }
   enum AttendanceStatus { PENDING PRESENT ABSENT }
   enum EventStatus { DRAFT UPCOMING IN_PROGRESS COMPLETED CANCELLED }
   type User { id: Int!, email: String!, role: UserRole!, fullName: String! }
   type Query { _placeholder: Boolean }
   type Mutation { _placeholder: Boolean }
   ${scheduleSchema}`,
);

describe('schedule GraphQL surface', () => {
  it('preserves the existing schedule read queries', () => {
    const queries = Object.keys(schema.getQueryType()!.getFields()).filter(
      (name) => name !== '_placeholder',
    );
    expect(queries.sort()).toEqual(['mySchedules', 'myShifts', 'schedule', 'schedules']);
    expect(Object.keys(schedulesResolver.Query!).sort()).toEqual([
      'mySchedules',
      'myShifts',
      'schedule',
      'schedules',
    ]);
  });

  it('exposes only self-signup and cancellation schedule mutations', () => {
    const mutations = Object.keys(schema.getMutationType()!.getFields()).filter(
      (name) => name !== '_placeholder',
    );
    expect(mutations.sort()).toEqual(['cancelSignup', 'signUpForShift']);
    expect(Object.keys(schedulesResolver.Mutation!).sort()).toEqual([
      'cancelSignup',
      'signUpForShift',
    ]);
  });

  it('rejects all retired generic schedule mutations during GraphQL validation', async () => {
    for (const field of ['createSchedule', 'updateSchedule', 'deleteSchedule']) {
      const result = await graphql({
        schema,
        source: `mutation { ${field} }`,
      });
      expect(
        result.errors?.some((error) => error.message.includes(`Cannot query field "${field}"`)),
      ).toBe(true);
    }
  });
});
