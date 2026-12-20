import type { Resolvers } from '../../generated/resolver-types.js';
import { createHealthService } from '../../modules/health/health.service.js';
import { shiftResolvers } from './shift.js';
import { authResolver } from './auth.resolver.js';
import { directoryResolver } from './directory.resolver.js';
import { schedulesResolver } from './schedules.resolver.js';
import { schedulePlanningResolver } from './schedule-planning.resolver.js';
import { eventsResolver } from './events.resolver.js';
import { attendanceResolver } from './attendance.resolver.js';
import { dashboardResolver } from './dashboard.resolver.js';
import { communicationsResolver } from './communications.resolver.js';

export const resolvers: Resolvers = {
  Query: {
    ...shiftResolvers.Query,

    health: (_parent, _args, context) => createHealthService(context.prisma).check(),

    ...eventsResolver.Query,
    ...directoryResolver.Query,
    ...authResolver.Query,
    ...schedulesResolver.Query,
    ...schedulePlanningResolver.Query,
    ...attendanceResolver.Query,
    ...dashboardResolver.Query,
    ...communicationsResolver.Query,
  },

  Mutation: {
    ...authResolver.Mutation,
    ...schedulesResolver.Mutation,
    ...schedulePlanningResolver.Mutation,
    ...shiftResolvers.Mutation,
    ...eventsResolver.Mutation,
    ...communicationsResolver.Mutation,
  },

  Shift: shiftResolvers.Shift,

  DashboardOverview: dashboardResolver.DashboardOverview,
  DashboardVolunteers: dashboardResolver.DashboardVolunteers,
  DashboardOperations: dashboardResolver.DashboardOperations,
};
