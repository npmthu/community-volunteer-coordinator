import { readFileSync } from 'node:fs';
import { buildSchema } from 'graphql';
import { describe, expect, it } from 'vitest';
import type { GraphQLContext } from '../context.js';
import { directoryResolver } from './directory.resolver.js';

const eventsSchema = readFileSync(new URL('../schema/events.graphql', import.meta.url), 'utf8');
const volunteersSchema = readFileSync(
  new URL('../schema/volunteers.graphql', import.meta.url),
  'utf8',
);

const schema = buildSchema(`
  type Query { _placeholder: Boolean }
  type Mutation { _placeholder: Boolean }
  ${eventsSchema}
  ${volunteersSchema}
`);

describe('directory resolver & schema', () => {
  it('preserves events array query and exposes searchEvents and volunteers', () => {
    const queryFields = schema.getQueryType()!.getFields();
    expect(queryFields.events.type.toString()).toBe('[Event!]!');
    expect(queryFields.searchEvents.type.toString()).toBe('EventPage!');
    expect(queryFields.volunteers.type.toString()).toBe('VolunteerPage!');
  });

  it('requires coordinator authentication for searchEvents and volunteers', () => {
    const searchEvents = directoryResolver.Query!.searchEvents as (
      parent: object,
      args: object,
      context: GraphQLContext,
      info: object,
    ) => unknown;
    const volunteers = directoryResolver.Query!.volunteers as (
      parent: object,
      args: object,
      context: GraphQLContext,
      info: object,
    ) => unknown;

    expect(() =>
      searchEvents({}, {}, { currentUser: null } as unknown as GraphQLContext, {}),
    ).toThrowError(/Authentication required/);
    expect(() =>
      volunteers({}, {}, { currentUser: null } as unknown as GraphQLContext, {}),
    ).toThrowError(/Authentication required/);

    const volunteerCtx = {
      currentUser: { userId: 9, role: 'VOLUNTEER', email: 'v@example.com' },
    } as unknown as GraphQLContext;

    expect(() => searchEvents({}, {}, volunteerCtx, {})).toThrowError(/Coordinator role required/);
    expect(() => volunteers({}, {}, volunteerCtx, {})).toThrowError(/Coordinator role required/);
  });
});
