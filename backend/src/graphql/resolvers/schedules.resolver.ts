import { GraphQLError } from 'graphql';
import type { Resolvers } from '../../generated/resolver-types.js';
import { createSchedulesService } from '../../modules/schedules/schedules.service.js';

function requireAuth(currentUser: { userId: number; role: string } | null | undefined) {
  if (!currentUser) {
    throw new GraphQLError('Unauthorized', {
      extensions: { code: 'UNAUTHENTICATED' },
    });
  }
  return currentUser;
}

function requireCoordinator(currentUser: { userId: number; role: string } | null | undefined) {
  const user = requireAuth(currentUser);
  if (user.role !== 'COORDINATOR') {
    throw new GraphQLError('Forbidden: Coordinator role required', {
      extensions: { code: 'FORBIDDEN' },
    });
  }
  return user;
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
  },

  Mutation: {
    createSchedule: (_parent, args, context) => {
      const user = requireAuth(context.currentUser);
      // Coordinator được xếp lịch cho bất kỳ volunteer nào; Volunteer chỉ được tự đăng ký cho chính mình
      if (user.role !== 'COORDINATOR' && user.userId !== args.input.volunteerId) {
        throw new GraphQLError('Forbidden: You can only schedule yourself', {
          extensions: { code: 'FORBIDDEN' },
        });
      }
      return createSchedulesService(context.prisma).create(args.input);
    },

    updateSchedule: (_parent, args, context) => {
      requireCoordinator(context.currentUser);
      return createSchedulesService(context.prisma).update(
        args.volunteerId,
        args.shiftId,
        args.input,
      );
    },

    deleteSchedule: (_parent, args, context) => {
      const user = requireAuth(context.currentUser);
      if (user.role !== 'COORDINATOR' && user.userId !== args.volunteerId) {
        throw new GraphQLError('Forbidden: You can only cancel your own schedule', {
          extensions: { code: 'FORBIDDEN' },
        });
      }
      return createSchedulesService(context.prisma).delete(args.volunteerId, args.shiftId);
    },
  },
};
