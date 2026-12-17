import { GraphQLError } from 'graphql';
import type { Resolvers } from '../../generated/resolver-types.js';
import { createApplyService } from '../../modules/schedules/apply.service.js';
import { createSchedulesService } from '../../modules/schedules/schedules.service.js';

function requireAuth(currentUser: { userId: number; role: string } | null | undefined) {
  if (!currentUser) {
    throw new GraphQLError('Unauthorized', {
      extensions: { code: 'UNAUTHENTICATED' },
    });
  }
  return currentUser;
}

export const schedulesResolver: Pick<Resolvers, 'Query' | 'Mutation'> = {
  Query: {
    schedules: (_parent, args, context) => {
      requireAuth(context.currentUser);
      return createSchedulesService(context.prisma).list({
        shiftId: args.shiftId,
        volunteerId: args.volunteerId,
        isAssigned: args.isAssigned,
      });
    },

    schedule: (_parent, args, context) => {
      requireAuth(context.currentUser);
      return createSchedulesService(context.prisma).getById(args.volunteerId, args.shiftId);
    },

    mySchedules: (_parent, _args, context) => {
      const user = requireAuth(context.currentUser);
      return createSchedulesService(context.prisma).list({
        volunteerId: user.userId,
      });
    },

    myShifts: (_parent, args, context) =>
      createApplyService(context.prisma).myShifts(args.when, context),
  },
  Mutation: {
    signUpForShift: (_parent, args, context) =>
      createApplyService(context.prisma).signUpForShift(args.shiftId, context),
    cancelSignup: (_parent, args, context) =>
      createApplyService(context.prisma).cancelSignup(args.shiftId, args.note, context),
  },
};
