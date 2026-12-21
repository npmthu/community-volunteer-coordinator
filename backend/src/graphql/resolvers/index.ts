import type { Resolvers } from '../../generated/resolver-types.js';
import { createHealthService } from '../../modules/health/health.service.js';
import { shiftResolvers } from './shift.js';
import { authResolver } from './auth.resolver.js';
import { directoryResolver } from './directory.resolver.js';
import { schedulesResolver } from './schedules.resolver.js';
import { eventsResolver } from './events.resolver.js';
import { attendanceResolver } from './attendance.resolver.js';
import { dashboardResolver } from './dashboard.resolver.js';
import { communicationsResolver } from './communications.resolver.js';
import { userProfileResolvers } from './userprofile.resolver.js';

export const resolvers: Resolvers = {
  Query: {
    ...shiftResolvers.Query,

    health: (_parent, _args, context) => createHealthService(context.prisma).check(),

    ...eventsResolver.Query,
    ...directoryResolver.Query,
    ...authResolver.Query,
    ...schedulesResolver.Query,
    ...attendanceResolver.Query,
    ...dashboardResolver.Query,
    ...communicationsResolver.Query,
    ...userProfileResolvers.Query,
  },

  Mutation: {
    ...authResolver.Mutation,
    ...schedulesResolver.Mutation,
    ...shiftResolvers.Mutation,
    ...eventsResolver.Mutation,
    ...attendanceResolver.Mutation,
    ...communicationsResolver.Mutation,
    ...userProfileResolvers.Mutation,
  },

  Shift: shiftResolvers.Shift,
  UserProfile: userProfileResolvers.UserProfile,

  DashboardOverview: dashboardResolver.DashboardOverview,
  DashboardVolunteers: dashboardResolver.DashboardVolunteers,
  DashboardOperations: dashboardResolver.DashboardOperations,
};
