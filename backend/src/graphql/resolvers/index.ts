import type { Resolvers } from '../../generated/resolver-types.js';
import { createHealthService } from '../../modules/health/health.service.js';
import { shiftResolvers } from './shift.js';
import { authResolver } from './auth.resolver.js';
import { directoryResolver } from './directory.resolver.js';
import { schedulesResolver } from './schedules.resolver.js';

export const resolvers: Resolvers = {
  Query: {
    ...shiftResolvers.Query,
    health: (_parent, _args, context) => createHealthService(context.prisma).check(),
    ...directoryResolver.Query,
    ...authResolver.Query,
    ...schedulesResolver.Query,
  },
  Mutation: {
    ...authResolver.Mutation,
    ...schedulesResolver.Mutation,
    ...shiftResolvers.Mutation,
  },
  Shift: shiftResolvers.Shift,
};
