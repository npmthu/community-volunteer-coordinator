import type { PrismaClient } from '@prisma/client';
import { readFileSync } from 'node:fs';
import { buildSchema, graphql, isObjectType } from 'graphql';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { dashboardResolver } from './dashboard.resolver.js';
import type { GraphQLContext } from '../context.js';
import { badUserInput } from '../../lib/errors.js';

const mocks = vi.hoisted(() => ({
  getOverview: vi.fn(),
  getOverviewTrends: vi.fn(),
  getEventAnalytics: vi.fn(),
  getUpcomingEvents: vi.fn(),
}));
vi.mock('../../modules/dashboard/dashboard.service.js', () => ({
  createDashboardService: () => mocks,
}));

const dashboardSDL = readFileSync(new URL('../schema/dashboard.graphql', import.meta.url), 'utf8');
const eventsSDL = readFileSync(new URL('../schema/events.graphql', import.meta.url), 'utf8');
const eventStatus = eventsSDL.match(/enum\s+EventStatus\s*\{[^}]*\}/)?.[0];
if (!eventStatus) throw new Error('EventStatus enum not found');
const schema = buildSchema(`type Query { _test: Boolean }\n${eventStatus}\n${dashboardSDL}`);
const queryType = schema.getQueryType();
const overviewType = schema.getType('DashboardOverview');
if (!queryType || !isObjectType(overviewType)) throw new Error('Dashboard schema missing');
// Adapt generated resolver signatures to GraphQL.js field resolver signatures.
const rootResolver = dashboardResolver.Query?.dashboardOverview;
if (typeof rootResolver !== 'function') throw new Error('Dashboard query resolver missing');
queryType.getFields().dashboardOverview!.resolve = rootResolver as unknown as NonNullable<
  ReturnType<typeof queryType.getFields>[string]['resolve']
>;
for (const name of ['summary', 'trends', 'eventAnalytics', 'upcomingEvents'] as const) {
  const resolver = dashboardResolver.DashboardOverview?.[name];
  if (typeof resolver !== 'function') throw new Error(`Missing resolver: ${name}`);
  overviewType.getFields()[name]!.resolve = resolver as unknown as NonNullable<
    ReturnType<typeof overviewType.getFields>[string]['resolve']
  >;
}

const event = {
  eventId: 101,
  title: 'Community Clean-up',
  categoryName: 'Environment',
  location: 'Community Park',
  address: 'Ho Chi Minh City',
  startDate: '2026-12-20',
  endDate: '2026-12-21',
  status: 'UPCOMING',
  totalShifts: 2,
  totalQuota: 15,
  assignedCount: 12,
  staffingRate: 80,
};
const summary = { totalEvents: 3, totalVolunteers: 10, totalShifts: 4, attendanceRate: 66.67 };
const series = {
  granularity: 'DAY',
  points: [
    { key: '2026-12-01', label: 'Dec 1', startDate: '2026-12-01', endDate: '2026-12-01', value: 3 },
  ],
};
const analytics = {
  statusDistribution: [{ status: 'UPCOMING', count: 3 }],
  categoryDistribution: [{ categoryId: 1, categoryName: 'Environment', count: 3 }],
};
const fields =
  'eventId title categoryName location address startDate endDate status totalShifts totalQuota assignedCount staffingRate';
const upcoming = `upcomingEvents { ${fields} }`;
const input = { startDate: '2026-12-01', endDate: '2026-12-31' };
function execute(
  selection = upcoming,
  user: { userId: number; role: string } | null = { userId: 1, role: 'COORDINATOR' },
  range = input,
) {
  return graphql({
    schema,
    source: `query Test($input: DashboardDateRangeInput!) { dashboardOverview(input: $input) { ${selection} } }`,
    variableValues: { input: range },
    contextValue: { prisma: {} as PrismaClient, currentUser: user } as GraphQLContext,
  });
}
function expectError(result: Awaited<ReturnType<typeof execute>>, code: string) {
  expect(result.errors?.[0]?.extensions.code).toBe(code);
  expect(result.data).toBeNull();
}

describe('dashboard upcoming events resolver', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.getOverview.mockResolvedValue({ summary });
    mocks.getOverviewTrends.mockResolvedValue({
      events: series,
      volunteers: series,
      shifts: series,
      attendanceRate: series,
    });
    mocks.getEventAnalytics.mockResolvedValue(analytics);
    mocks.getUpcomingEvents.mockResolvedValue([event]);
  });
  it('UE-RES-01 - returns upcoming event fields', async () => {
    const result = await execute();
    expect(result.errors).toBeUndefined();
    expect(result.data).toEqual({ dashboardOverview: { upcomingEvents: [event] } });
  });
  it('UE-RES-02 - applies GraphQL default limit', async () => {
    const result = await execute();
    expect(result.errors).toBeUndefined();
    expect(mocks.getUpcomingEvents).toHaveBeenCalledExactlyOnceWith(1, 5);
  });
  it('UE-RES-03 - forwards custom limit', async () => {
    const result = await execute('upcomingEvents(limit: 3) { eventId }');
    expect(result.errors).toBeUndefined();
    expect(mocks.getUpcomingEvents).toHaveBeenCalledExactlyOnceWith(1, 3);
  });
  it('UE-RES-04 - rejects unauthenticated users', async () => {
    expectError(await execute(upcoming, null), 'UNAUTHENTICATED');
    expect(mocks.getUpcomingEvents).not.toHaveBeenCalled();
  });
  it('UE-RES-05 - rejects volunteers', async () => {
    expectError(await execute(upcoming, { userId: 9, role: 'VOLUNTEER' }), 'FORBIDDEN');
    expect(mocks.getUpcomingEvents).not.toHaveBeenCalled();
  });
  it('UE-RES-06 - forwards authenticated coordinator ID', async () => {
    const result = await execute(upcoming, { userId: 2, role: 'COORDINATOR' });
    expect(result.errors).toBeUndefined();
    expect(mocks.getUpcomingEvents).toHaveBeenCalledExactlyOnceWith(2, 5);
  });
  it('UE-RES-07 - rejects invalid date ranges before calling service', async () => {
    for (const range of [
      { startDate: '2026-02-30', endDate: '2026-03-01' },
      { startDate: '2026-12-31', endDate: '2026-12-01' },
    ]) {
      expectError(
        await execute(upcoming, { userId: 1, role: 'COORDINATOR' }, range),
        'BAD_USER_INPUT',
      );
    }
    expect(mocks.getUpcomingEvents).not.toHaveBeenCalled();
  });
  it('UE-RES-08 - propagates invalid limit error from service', async () => {
    mocks.getUpcomingEvents.mockRejectedValue(
      badUserInput('Upcoming events limit must be an integer between 1 and 20.'),
    );
    expectError(await execute('upcomingEvents(limit: 21) { eventId }'), 'BAD_USER_INPUT');
    expect(mocks.getUpcomingEvents).toHaveBeenCalledExactlyOnceWith(1, 21);
  });
  it('UE-RES-09 - resolves upcoming events only when selected', async () => {
    expect((await execute()).errors).toBeUndefined();
    expect(mocks.getUpcomingEvents).toHaveBeenCalledTimes(1);
    expect(mocks.getOverview).not.toHaveBeenCalled();
    expect(mocks.getOverviewTrends).not.toHaveBeenCalled();
    expect(mocks.getEventAnalytics).not.toHaveBeenCalled();
  });
  it('UE-RES-10 - skips upcoming events for summary-only query', async () => {
    const result = await execute('summary { totalEvents }');
    expect(result.errors).toBeUndefined();
    expect(result.data).toEqual({ dashboardOverview: { summary: { totalEvents: 3 } } });
    expect(mocks.getOverview).toHaveBeenCalledTimes(1);
    expect(mocks.getUpcomingEvents).not.toHaveBeenCalled();
  });
  it('UE-RES-11 - keeps upcoming events independent of date range', async () => {
    const user = { userId: 1, role: 'COORDINATOR' };
    const first = await execute(upcoming, user, input);
    const second = await execute(upcoming, user, {
      startDate: '2099-01-01',
      endDate: '2099-01-31',
    });
    expect(first.errors).toBeUndefined();
    expect(second.errors).toBeUndefined();
    expect(first.data).toEqual(second.data);
    expect(mocks.getUpcomingEvents.mock.calls).toEqual([
      [1, 5],
      [1, 5],
    ]);
  });
  it('UE-RES-12 - resolves combined dashboard query', async () => {
    const result = await execute(
      `summary { totalEvents } trends { events { granularity } } eventAnalytics { statusDistribution { status count } } ${upcoming}`,
    );
    expect(result.errors).toBeUndefined();
    expect(result.data).toEqual({
      dashboardOverview: {
        summary: { totalEvents: 3 },
        trends: { events: { granularity: 'DAY' } },
        eventAnalytics: { statusDistribution: analytics.statusDistribution },
        upcomingEvents: [event],
      },
    });
    expect(mocks.getOverview).toHaveBeenCalledExactlyOnceWith(1, input);
    expect(mocks.getOverviewTrends).toHaveBeenCalledExactlyOnceWith(1, input);
    expect(mocks.getEventAnalytics).toHaveBeenCalledExactlyOnceWith(1, input);
    expect(mocks.getUpcomingEvents).toHaveBeenCalledExactlyOnceWith(1, 5);
  });
});
