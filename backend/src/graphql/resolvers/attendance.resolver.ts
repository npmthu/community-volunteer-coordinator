import type { Resolvers } from '../../generated/resolver-types.js';
import { createAttendanceService } from '../../modules/attendance/attendance.service.js';
import { requireAttendanceOwner } from '../../modules/attendance/attendance.authorization.js';
import { forbidden, unauthenticated } from '../../lib/errors.js';
import { createAttendanceRosterService } from '../../modules/attendance/attendance.roster.service.js';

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

export const attendanceResolver: Pick<Resolvers, 'Query'> = {
  Query: {
    attendances: (_parent, args, context) => {
      const user = requireCoordinator(context.currentUser);

      return createAttendanceService(context.prisma).list({
        shiftId: args.shiftId,
        volunteerId: args.volunteerId,
        status: args.status,
        coordinatorId: user.userId,
      });
    },

    attendance: async (_parent, args, context) => {
      const user = requireAuth(context.currentUser);

      if (user.role === 'COORDINATOR') {
        await requireAttendanceOwner(context.prisma, args.shiftId, user.userId);
      } else if (user.userId !== args.volunteerId) {
        throw forbidden('You can only view your own attendance record.');
      }

      return createAttendanceService(context.prisma).getById(args.volunteerId, args.shiftId);
    },

    attendanceRoster: (_parent, args, context) => {
      const user = requireCoordinator(context.currentUser);

      return createAttendanceRosterService(context.prisma).list(user.userId, {
        eventId: args.eventId,
        shiftId: args.shiftId,
      });
    },

    myAttendances: (_parent, _args, context) => {
      const user = requireAuth(context.currentUser);

      return createAttendanceService(context.prisma).list({
        volunteerId: user.userId,
      });
    },
  },
};
