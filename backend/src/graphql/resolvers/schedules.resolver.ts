import { GraphQLError } from 'graphql';
import type { Resolvers } from '../../generated/resolver-types.js';
import { createApplyService } from '../../modules/schedules/apply.service.js';
import { createSchedulesService } from '../../modules/schedules/schedules.service.js';
import { createWaitlistService } from '../../modules/schedules/waitlist.service.js';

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
    throw new GraphQLError('Forbidden', {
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

    myShifts: (_parent, args, context) =>
      createApplyService(context.prisma).myShifts(args.when, context),
  },
  Mutation: {
    createSchedule: (_parent, args, context) => {
      requireCoordinator(context.currentUser);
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
      requireCoordinator(context.currentUser);
      return createSchedulesService(context.prisma).delete(args.volunteerId, args.shiftId);
    },

    signUpForShift: (_parent, args, context) =>
      createApplyService(context.prisma).signUpForShift(args.shiftId, context),

    cancelSignup: (_parent, args, context) =>
      createApplyService(context.prisma).cancelSignup(args.shiftId, args.note, context),

    joinShiftWaitlist: (_parent, args, context) =>
      createWaitlistService(context.prisma).joinShiftWaitlist(args.shiftId, context),

    joinEventWaitlist: (_parent, args, context) =>
      createWaitlistService(context.prisma).joinEventWaitlist(args.eventId, context),

    leaveShiftWaitlist: (_parent, args, context) =>
      createWaitlistService(context.prisma).leaveShiftWaitlist(args.shiftId, context),

    leaveEventWaitlist: (_parent, args, context) =>
      createWaitlistService(context.prisma).leaveEventWaitlist(args.eventId, context),

    promoteFromWaitlist: (_parent, args, context) =>
      createWaitlistService(context.prisma).promoteFromWaitlist(
        args.shiftId,
        args.volunteerId,
        context,
      ),
  },
};
