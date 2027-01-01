import type { PrismaClient } from '@prisma/client';
import { attendanceInclude } from './attendance.mapper.js';

interface AttendanceRosterFilter {
  coordinatorId: number;
  eventId?: number | null;
  shiftId?: number | null;
}

export function createAttendanceRepository(prisma: PrismaClient) {
  return {
    findRoster(filter: AttendanceRosterFilter) {
      return prisma.schedule.findMany({
        where: {
          isAssigned: true,
          ...(filter.shiftId != null ? { shiftId: filter.shiftId } : {}),
          shift: {
            ...(filter.eventId != null ? { eventId: filter.eventId } : {}),
            event: {
              coordinatorId: filter.coordinatorId,
              status: { not: 'CANCELLED' },
            },
          },
        },
        include: {
          volunteer: attendanceInclude.schedule.include.volunteer,
          shift: {
            select: {
              ...attendanceInclude.schedule.include.shift.select,
              event: {
                select: { title: true },
              },
            },
          },
          attendance: {
            select: {
              status: true,
              checkinTime: true,
            },
          },
        },
        orderBy: [{ shiftId: 'asc' }, { volunteerId: 'asc' }],
      });
    },
  };
}
