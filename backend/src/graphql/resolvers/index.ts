import type { Resolvers } from '../../generated/resolver-types.js';
import { createHealthService } from '../../modules/health/health.service.js';
import { shiftResolvers } from './shift.resolver.js';
import { authResolver } from './auth.resolver.js';
import { directoryResolver } from './directory.resolver.js';
import { schedulesResolver } from './schedules.resolver.js';
import { schedulePlanningResolver } from './schedule-planning.resolver.js';
import { eventsResolver } from './events.resolver.js';
import { attendanceResolver } from './attendance.resolver.js';
import { dashboardResolver } from './dashboard.resolver.js';
import { qrResolver } from './qr.resolver.js';
import { communicationsResolver } from './communications.resolver.js';
import { notificationsResolver } from './notifications.resolver.js';
import { userProfileResolvers } from './userprofile.resolver.js';
import { skillsResolvers } from './skills.resolver.js';
import { volunteersResolver } from './volunteers.resolver.js';

export const resolvers: Resolvers = {
  Query: {
    ...shiftResolvers.Query,

    health: (_parent, _args, context) => createHealthService(context.prisma).check(),

    ...eventsResolver.Query,
    ...directoryResolver.Query,
    ...volunteersResolver.Query,
    ...authResolver.Query,
    ...schedulesResolver.Query,
    ...schedulePlanningResolver.Query,
    ...attendanceResolver.Query,
    ...dashboardResolver.Query,
    ...qrResolver.Query,
    ...communicationsResolver.Query,
    ...notificationsResolver.Query,
    ...userProfileResolvers.Query,
    ...skillsResolvers.Query,
  },

  Mutation: {
    ...authResolver.Mutation,
    ...schedulesResolver.Mutation,
    ...shiftResolvers.Mutation,
    ...eventsResolver.Mutation,
    ...qrResolver.Mutation,
    ...communicationsResolver.Mutation,
    ...notificationsResolver.Mutation,
    ...userProfileResolvers.Mutation,
    ...volunteersResolver.Mutation,
  },

  Shift: shiftResolvers.Shift,
  UserProfile: userProfileResolvers.UserProfile,

  DashboardOverview: dashboardResolver.DashboardOverview,
  DashboardVolunteers: dashboardResolver.DashboardVolunteers,
  DashboardOperations: dashboardResolver.DashboardOperations,
};
