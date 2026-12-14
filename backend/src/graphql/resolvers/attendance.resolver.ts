import type { Resolvers } from '../../generated/resolver-types.js';
import { createAttendanceService } from '../../modules/attendance/attendance.service.js';
import { forbidden, unauthenticated } from '../../lib/errors.js';

function requireAuth(currentUser: { userId: number; role: string } | null | undefined) {
  if (!currentUser) {
    throw unauthenticated();
  }
  return currentUser;
}

function requireCoordinator(currentUser: { userId: number; role: string } | null | undefined) {
  const user = requireAuth(currentUser);
  if (user.role !== 'COORDINATOR') {
    throw forbidden('Coordinator role required.');
  }
  return user;
}

export const attendanceResolver: Pick<Resolvers, 'Query' | 'Mutation'> = {
  Query: {
    attendances: (_parent, args, context) => {
      requireCoordinator(context.currentUser);
      return createAttendanceService(context.prisma).list({
        shiftId: args.shiftId,
        volunteerId: args.volunteerId,
        status: args.status,
      });
    },

    attendance: (_parent, args, context) => {
      const user = requireAuth(context.currentUser);
      if (user.role !== 'COORDINATOR' && user.userId !== args.volunteerId) {
        throw forbidden('You can only view your own attendance record.');
      }
      return createAttendanceService(context.prisma).getById(args.volunteerId, args.shiftId);
    },

    myAttendances: (_parent, _args, context) => {
      const user = requireAuth(context.currentUser);
      return createAttendanceService(context.prisma).list({
        volunteerId: user.userId,
      });
    },
  },

  Mutation: {
    createAttendance: (_parent, args, context) => {
      const user = requireAuth(context.currentUser);
      if (user.role !== 'COORDINATOR' && user.userId !== args.input.volunteerId) {
        throw forbidden('You can only check in or create attendance for yourself.');
      }
      return createAttendanceService(context.prisma).create(args.input);
    },

    updateAttendance: (_parent, args, context) => {
      requireCoordinator(context.currentUser);
      return createAttendanceService(context.prisma).update(
        args.volunteerId,
        args.shiftId,
        args.input,
      );
    },

    deleteAttendance: (_parent, args, context) => {
      requireCoordinator(context.currentUser);
      return createAttendanceService(context.prisma).delete(args.volunteerId, args.shiftId);
    },
  },
};
