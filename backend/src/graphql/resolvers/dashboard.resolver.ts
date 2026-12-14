import type { Resolvers } from '../../generated/resolver-types.js';

import { forbidden, unauthenticated } from '../../lib/errors.js';

import { createDashboardService } from '../../modules/dashboard/dashboard.service.js';

import { normalizeDashboardDateRange } from '../../modules/dashboard/dashboard.time.js';

// AUTHENTICATION & AUTHORIZATION

function requireCoordinator(
  currentUser:
    | {
        userId: number;
        role: string;
      }
    | null
    | undefined,
) {
  if (!currentUser) {
    throw unauthenticated();
  }

  if (currentUser.role !== 'COORDINATOR') {
    throw forbidden('Coordinator role required.');
  }

  return currentUser;
}

type OperationsLoader = ReturnType<
  ReturnType<typeof createDashboardService>['createOperationsLoader']
>;

const operationsLoaders = new WeakMap<object, OperationsLoader>();

function getOperationsLoader(
  parent: {
    coordinatorId: number;
    input: {
      startDate: string;
      endDate: string;
    };
  },
  prisma: Parameters<typeof createDashboardService>[0],
): OperationsLoader {
  const existing = operationsLoaders.get(parent);

  if (existing) {
    return existing;
  }

  const loader = createDashboardService(prisma).createOperationsLoader(
    parent.coordinatorId,
    parent.input,
  );

  operationsLoaders.set(parent, loader);

  return loader;
}

// DASHBOARD RESOLVER

export const dashboardResolver: Pick<
  Resolvers,
  'Query' | 'DashboardOverview' | 'DashboardVolunteers' | 'DashboardOperations'
> = {
  Query: {
    dashboardOperations: (_parent, args, context) => {
      const user = requireCoordinator(context.currentUser);

      normalizeDashboardDateRange(args.input);

      return {
        coordinatorId: user.userId,
        input: args.input,
      };
    },

    volunteerRanking: (_parent, args, context) => {
      const user = requireCoordinator(context.currentUser);

      return createDashboardService(context.prisma).getVolunteerRanking(user.userId, args.input);
    },

    dashboardVolunteers: (_parent, args, context) => {
      const user = requireCoordinator(context.currentUser);

      normalizeDashboardDateRange(args.input);

      return {
        coordinatorId: user.userId,
        input: args.input,
      };
    },

    dashboardOverview: (_parent, args, context) => {
      const user = requireCoordinator(context.currentUser);

      normalizeDashboardDateRange(args.input);

      return {
        coordinatorId: user.userId,
        input: args.input,
      };
    },
  },

  DashboardOperations: {
    attentionRequired: (parent, args, context) =>
      getOperationsLoader(parent, context.prisma).attentionRequired(args.limit),

    weeklyActivityHeatmap: (parent, _args, context) =>
      getOperationsLoader(parent, context.prisma).weeklyActivityHeatmap(),

    trends: (parent, _args, context) => getOperationsLoader(parent, context.prisma).trends(),

    summary: (parent, _args, context) => getOperationsLoader(parent, context.prisma).summary(),
  },

  DashboardVolunteers: {
    availability: (_parent, _args, context) => {
      return createDashboardService(context.prisma).getVolunteerAvailability();
    },

    skillsDistribution: (_parent, _args, context) => {
      return createDashboardService(context.prisma).getVolunteerSkillsDistribution();
    },

    trends: (parent, _args, context) => {
      return createDashboardService(context.prisma).getVolunteerTrends(
        parent.coordinatorId,
        parent.input,
      );
    },

    summary: async (parent, _args, context) => {
      const result = await createDashboardService(context.prisma).getVolunteers(
        parent.coordinatorId,
        parent.input,
      );

      return result.summary;
    },
  },

  DashboardOverview: {
    // OVERVIEW SUMMARY

    summary: async (parent, _args, context) => {
      const result = await createDashboardService(context.prisma).getOverview(
        parent.coordinatorId,
        parent.input,
      );

      return result.summary;
    },

    // DYNAMIC AREA CHART

    trends: (parent, _args, context) => {
      return createDashboardService(context.prisma).getOverviewTrends(
        parent.coordinatorId,
        parent.input,
      );
    },

    // EVENT ANALYTICS

    eventAnalytics: (parent, _args, context) => {
      return createDashboardService(context.prisma).getEventAnalytics(
        parent.coordinatorId,
        parent.input,
      );
    },

    // UPCOMING EVENTS

    upcomingEvents: (parent, args, context) => {
      return createDashboardService(context.prisma).getUpcomingEvents(
        parent.coordinatorId,
        args.limit,
      );
    },
  },
};
