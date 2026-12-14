import type { PrismaClient } from '@prisma/client';

import { describe, expect, it, vi, beforeEach } from 'vitest';

import { graphql, buildSchema, isObjectType } from 'graphql';

import { readFileSync } from 'node:fs';

import { dashboardResolver } from './dashboard.resolver.js';

import type { GraphQLContext } from '../context.js';

// MOCK DASHBOARD SERVICE

const mocks = vi.hoisted(() => ({
  getOverview: vi.fn(),
  getOverviewTrends: vi.fn(),
  getEventAnalytics: vi.fn(),
}));

vi.mock('../../modules/dashboard/dashboard.service.js', () => ({
  createDashboardService: vi.fn(() => ({
    getOverview: mocks.getOverview,
    getOverviewTrends: mocks.getOverviewTrends,
    getEventAnalytics: mocks.getEventAnalytics,
  })),
}));

// MOCK DATA

const summary = {
  totalEvents: 3,
  totalVolunteers: 10,
  totalShifts: 4,
  attendanceRate: 66.67,
};

function createSeries(value: number | null) {
  return {
    granularity: 'DAY',
    points: [
      {
        key: '2026-12-01',
        label: 'Dec 1',
        startDate: '2026-12-01',
        endDate: '2026-12-01',
        value,
      },
    ],
  };
}

const trends = {
  events: createSeries(3),
  volunteers: createSeries(2),
  shifts: createSeries(4),
  attendanceRate: createSeries(66.67),
};

const input = {
  startDate: '2026-12-01',
  endDate: '2026-12-01',
};

// GRAPHQL TEST SCHEMA

const dashboardTypeDefs = readFileSync(
  new URL('../schema/dashboard.graphql', import.meta.url),
  'utf8',
);

const eventsTypeDefs = readFileSync(new URL('../schema/events.graphql', import.meta.url), 'utf8');
const eventStatusEnum = eventsTypeDefs.match(/enum\s+EventStatus\s*\{[^}]*\}/)?.[0];
if (!eventStatusEnum) throw new Error('EventStatus enum not found');

const schema = buildSchema(
  `type Query { _test: Boolean }
   ${eventStatusEnum}
   ${dashboardTypeDefs}`,
);

const queryFields = schema.getQueryType()!.getFields();

queryFields.dashboardOverview.resolve = dashboardResolver.Query!
  .dashboardOverview as typeof queryFields.dashboardOverview.resolve;

const overviewType = schema.getType('DashboardOverview');

if (!isObjectType(overviewType)) {
  throw new Error('DashboardOverview type not found');
}

const overviewFields = overviewType.getFields();

overviewFields.summary.resolve = dashboardResolver.DashboardOverview!
  .summary as typeof overviewFields.summary.resolve;

overviewFields.trends.resolve = dashboardResolver.DashboardOverview!
  .trends as typeof overviewFields.trends.resolve;

overviewFields.eventAnalytics.resolve = dashboardResolver.DashboardOverview!
  .eventAnalytics as typeof overviewFields.eventAnalytics.resolve;

// TEST QUERIES

const summaryQuery = `
  query Overview($input: DashboardDateRangeInput!) {
    dashboardOverview(input: $input) {
      summary {
        totalEvents
        totalVolunteers
        totalShifts
        attendanceRate
      }
    }
  }
`;

const trendsQuery = `
  query OverviewTrends($input: DashboardDateRangeInput!) {
    dashboardOverview(input: $input) {
      trends {
        events {
          granularity
          points {
            key
            label
            startDate
            endDate
            value
          }
        }

        volunteers {
          granularity
          points {
            value
          }
        }

        shifts {
          granularity
          points {
            value
          }
        }

        attendanceRate {
          granularity
          points {
            value
          }
        }
      }
    }
  }
`;

const fullQuery = `
  query FullOverview($input: DashboardDateRangeInput!) {
    dashboardOverview(input: $input) {
      summary {
        totalEvents
        totalVolunteers
        totalShifts
        attendanceRate
      }

      trends {
        events {
          granularity
          points {
            value
          }
        }

        volunteers {
          granularity
          points {
            value
          }
        }

        shifts {
          granularity
          points {
            value
          }
        }

        attendanceRate {
          granularity
          points {
            value
          }
        }
      }
    }
  }
`;

// ========================================
// TEST HELPERS
// ========================================

function createContext(
  role: 'COORDINATOR' | 'VOLUNTEER' | null = 'COORDINATOR',

  userId = 1,
): GraphQLContext {
  return {
    prisma: {} as PrismaClient,

    currentUser: role
      ? {
          userId,
          role,
        }
      : null,
  } as GraphQLContext;
}

async function executeQuery(source: string, contextValue = createContext(), dateInput = input) {
  return graphql({
    schema,
    source,
    contextValue,

    variableValues: {
      input: dateInput,
    },
  });
}

function expectNoServiceCalls() {
  expect(mocks.getEventAnalytics).not.toHaveBeenCalled();
  expect(mocks.getOverview).not.toHaveBeenCalled();

  expect(mocks.getOverviewTrends).not.toHaveBeenCalled();
}

// RESOLVER TEST SUITE

describe('dashboard graphql resolver', () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mocks.getOverview.mockResolvedValue({
      summary,
    });

    mocks.getOverviewTrends.mockResolvedValue(trends);
  });

  it('RES-01 - allows coordinator access', async () => {
    const result = await executeQuery(summaryQuery, createContext('COORDINATOR'));

    expect(result.errors).toBeUndefined();

    expect(result.data).toEqual({
      dashboardOverview: {
        summary,
      },
    });
  });

  it('RES-02 - rejects unauthenticated users', async () => {
    const result = await executeQuery(fullQuery, createContext(null));

    expect(result.errors?.[0]?.extensions.code).toBe('UNAUTHENTICATED');

    expectNoServiceCalls();
  });

  it('RES-03 - rejects volunteer access', async () => {
    const result = await executeQuery(fullQuery, createContext('VOLUNTEER'));

    expect(result.errors?.[0]?.extensions.code).toBe('FORBIDDEN');

    expectNoServiceCalls();
  });

  it('RES-04 - rejects invalid calendar dates', async () => {
    const result = await executeQuery(fullQuery, createContext(), {
      startDate: '2026-02-30',
      endDate: '2026-03-01',
    });

    expect(result.errors?.[0]?.extensions.code).toBe('BAD_USER_INPUT');

    expectNoServiceCalls();
  });

  it('RES-05 - rejects reversed date ranges', async () => {
    const result = await executeQuery(fullQuery, createContext(), {
      startDate: '2026-12-31',
      endDate: '2026-12-01',
    });

    expect(result.errors?.[0]?.extensions.code).toBe('BAD_USER_INPUT');

    expectNoServiceCalls();
  });

  it('RES-06 - calls only summary service', async () => {
    const result = await executeQuery(summaryQuery);

    expect(result.errors).toBeUndefined();

    expect(mocks.getOverview).toHaveBeenCalledTimes(1);

    expect(mocks.getOverviewTrends).not.toHaveBeenCalled();

    expect(result.data).toEqual({
      dashboardOverview: {
        summary,
      },
    });
  });

  it('RES-07 - calls only trend service', async () => {
    const result = await executeQuery(trendsQuery);

    expect(result.errors).toBeUndefined();

    expect(mocks.getOverview).not.toHaveBeenCalled();

    expect(mocks.getOverviewTrends).toHaveBeenCalledTimes(1);

    expect(result.data).toMatchObject({
      dashboardOverview: {
        trends: {
          events: {
            granularity: 'DAY',
            points: [
              {
                key: '2026-12-01',
                value: 3,
              },
            ],
          },

          volunteers: {
            points: [{ value: 2 }],
          },

          shifts: {
            points: [{ value: 4 }],
          },

          attendanceRate: {
            points: [{ value: 66.67 }],
          },
        },
      },
    });
  });

  it('RES-08 - calls both services when requested', async () => {
    const result = await executeQuery(fullQuery);

    expect(result.errors).toBeUndefined();

    expect(mocks.getOverview).toHaveBeenCalledTimes(1);

    expect(mocks.getOverviewTrends).toHaveBeenCalledTimes(1);

    expect(result.data).toMatchObject({
      dashboardOverview: {
        summary,

        trends: {
          events: {
            points: [{ value: 3 }],
          },

          volunteers: {
            points: [{ value: 2 }],
          },

          shifts: {
            points: [{ value: 4 }],
          },

          attendanceRate: {
            points: [{ value: 66.67 }],
          },
        },
      },
    });
  });

  it('RES-09 - uses authenticated coordinator ID', async () => {
    const result = await executeQuery(fullQuery, createContext('COORDINATOR', 2));

    expect(result.errors).toBeUndefined();

    expect(mocks.getOverview).toHaveBeenCalledWith(2, input);

    expect(mocks.getOverviewTrends).toHaveBeenCalledWith(2, input);
  });

  it('RES-10 - propagates service failures', async () => {
    mocks.getOverviewTrends.mockRejectedValue(new Error('Database unavailable'));

    const result = await executeQuery(trendsQuery);

    expect(result.errors?.[0]?.message).toBe('Database unavailable');

    expect(result.data).toBeNull();
  });
});

// EVENT ANALYTICS
const analytics = {
  statusDistribution: [
    { status: 'DRAFT', count: 0 },
    { status: 'UPCOMING', count: 1 },
    { status: 'IN_PROGRESS', count: 0 },
    { status: 'COMPLETED', count: 1 },
    { status: 'CANCELLED', count: 1 },
  ],
  categoryDistribution: [
    { categoryId: 1, categoryName: 'Community', count: 2 },
    { categoryId: 2, categoryName: 'Education', count: 1 },
  ],
};
const analyticsSelection = `eventAnalytics {
  statusDistribution { status count }
  categoryDistribution { categoryId categoryName count }
}`;
const analyticsQuery = `query Analytics($input: DashboardDateRangeInput!) {
  dashboardOverview(input: $input) { ${analyticsSelection} }
}`;
const combinedQuery = fullQuery.replace('summary {', `${analyticsSelection} summary {`);

describe('dashboard event analytics resolver', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.getOverview.mockResolvedValue({ summary });
    mocks.getOverviewTrends.mockResolvedValue(trends);
    mocks.getEventAnalytics.mockResolvedValue(analytics);
  });

  it('EA-RES-01 - returns analytics data', async () => {
    const result = await executeQuery(analyticsQuery);
    expect(result.errors).toBeUndefined();
    expect(result.data).toEqual({ dashboardOverview: { eventAnalytics: analytics } });
  });

  it('EA-RES-02 - rejects unauthenticated access', async () => {
    const result = await executeQuery(analyticsQuery, createContext(null));
    expect(result.errors?.[0]?.extensions.code).toBe('UNAUTHENTICATED');
    expectNoServiceCalls();
  });

  it('EA-RES-03 - rejects volunteer access', async () => {
    const result = await executeQuery(analyticsQuery, createContext('VOLUNTEER'));
    expect(result.errors?.[0]?.extensions.code).toBe('FORBIDDEN');
    expectNoServiceCalls();
  });

  it('EA-RES-04 - rejects invalid calendar dates', async () => {
    const result = await executeQuery(analyticsQuery, createContext(), {
      startDate: '2026-02-30',
      endDate: '2026-03-01',
    });
    expect(result.errors?.[0]?.extensions.code).toBe('BAD_USER_INPUT');
    expectNoServiceCalls();
  });

  it('EA-RES-05 - rejects reversed date ranges', async () => {
    const result = await executeQuery(analyticsQuery, createContext(), {
      startDate: '2026-12-31',
      endDate: '2026-12-01',
    });
    expect(result.errors?.[0]?.extensions.code).toBe('BAD_USER_INPUT');
    expectNoServiceCalls();
  });

  it('EA-RES-06 - calls only analytics service', async () => {
    const result = await executeQuery(analyticsQuery);
    expect(result.errors).toBeUndefined();
    expect(mocks.getEventAnalytics).toHaveBeenCalledTimes(1);
    expect(mocks.getOverview).not.toHaveBeenCalled();
    expect(mocks.getOverviewTrends).not.toHaveBeenCalled();
  });

  it('EA-RES-07 - skips analytics when only summary or trends are requested', async () => {
    const summaryResult = await executeQuery(summaryQuery);
    const trendResult = await executeQuery(trendsQuery);
    expect(summaryResult.errors).toBeUndefined();
    expect(trendResult.errors).toBeUndefined();
    expect(mocks.getOverview).toHaveBeenCalledTimes(1);
    expect(mocks.getOverviewTrends).toHaveBeenCalledTimes(1);
    expect(mocks.getEventAnalytics).not.toHaveBeenCalled();
  });

  it('EA-RES-08 - calls all three services when requested', async () => {
    const result = await executeQuery(combinedQuery);
    expect(result.errors).toBeUndefined();
    expect(mocks.getOverview).toHaveBeenCalledTimes(1);
    expect(mocks.getOverviewTrends).toHaveBeenCalledTimes(1);
    expect(mocks.getEventAnalytics).toHaveBeenCalledTimes(1);
    expect(result.data).toMatchObject({
      dashboardOverview: {
        summary,
        eventAnalytics: analytics,
        trends: { events: { points: [{ value: 3 }] } },
      },
    });
  });

  it('EA-RES-09 - passes authenticated coordinator ID and input', async () => {
    const result = await executeQuery(analyticsQuery, createContext('COORDINATOR', 2));
    expect(result.errors).toBeUndefined();
    expect(mocks.getEventAnalytics).toHaveBeenCalledWith(2, input);
  });

  it('EA-RES-10 - propagates analytics service errors', async () => {
    mocks.getEventAnalytics.mockRejectedValue(new Error('Database unavailable'));
    const result = await executeQuery(analyticsQuery);
    expect(result.errors?.[0]?.message).toBe('Database unavailable');
    expect(result.errors?.[0]?.path).toEqual(['dashboardOverview', 'eventAnalytics']);
    expect(result.data).toBeNull();
  });
});
