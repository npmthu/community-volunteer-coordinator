import { GraphQLError } from 'graphql';
import type { ScheduleStatus } from '@prisma/client';
import type { Resolvers } from '../../generated/resolver-types.js';
import { createApplyService } from '../../modules/schedules/apply.service.js';
import { createSchedulesService } from '../../modules/schedules/schedules.service.js';

function requireAuth(currentUser: { userId: number; role: string } | null | undefined) {
  if (!currentUser) {
    throw new GraphQLError('Unauthorized', {
      extensions: { code: 'UNAUTHENTICATED', reason: 'AUTHENTICATION_REQUIRED' },
    });
  }
  return currentUser;
}

function requireCoordinator(currentUser: { userId: number; role: string } | null | undefined) {
  const user = requireAuth(currentUser);
  if (user.role !== 'COORDINATOR') {
    throw new GraphQLError('Forbidden', {
      extensions: { code: 'FORBIDDEN', reason: 'COORDINATOR_ROLE_REQUIRED' },
    });
  }
  return user;
}

const toDbStatus = (status: string | null | undefined) =>
  status == null ? undefined : (status as ScheduleStatus);

export const schedulesResolver: Pick<Resolvers, 'Query' | 'Mutation'> = {
  Query: {
    schedules: (_parent, args, context) => {
      requireAuth(context.currentUser);
      return createSchedulesService(context.prisma).list({
        shiftId: args.shiftId,
        volunteerId: args.volunteerId,
        eventId: args.eventId,
        status: toDbStatus(args.status),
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
      return createSchedulesService(context.prisma).create({
        volunteerId: args.input.volunteerId,
        shiftId: args.input.shiftId,
        status: toDbStatus(args.input.status),
        notes: args.input.notes,
      });
    },

    updateSchedule: (_parent, args, context) => {
      requireCoordinator(context.currentUser);
      return createSchedulesService(context.prisma).update(args.volunteerId, args.shiftId, {
        status: toDbStatus(args.input.status),
        notes: args.input.notes,
      });
    },

    deleteSchedule: (_parent, args, context) => {
      requireCoordinator(context.currentUser);
      return createSchedulesService(context.prisma).delete(args.volunteerId, args.shiftId);
    },

    signUpForShift: (_parent, args, context) =>
      createApplyService(context.prisma).signUpForShift(args.shiftId, context),

    cancelSignup: (_parent, args, context) =>
      createApplyService(context.prisma).cancelSignup(args.shiftId, args.note, context),
  },
};
