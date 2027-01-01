import type { PrismaClient } from '@prisma/client';
import { attendanceInclude, formatAttendance } from './attendance.mapper.js';
import type { AttendanceFilter } from './attendance.types.js';

export type { AttendanceFilter } from './attendance.types.js';

export function createAttendanceService(prisma: PrismaClient) {
  return {
    async list(filter?: AttendanceFilter) {
      const records = await prisma.attendance.findMany({
        where: {
          ...(filter?.shiftId != null ? { shiftId: filter.shiftId } : {}),
          ...(filter?.volunteerId != null ? { volunteerId: filter.volunteerId } : {}),
          ...(filter?.status != null ? { status: filter.status } : {}),
          ...(filter?.coordinatorId != null
            ? {
                schedule: {
                  shift: {
                    event: {
                      coordinatorId: filter.coordinatorId,
                    },
                  },
                },
              }
            : {}),
        },
        include: attendanceInclude,
        orderBy: [{ shiftId: 'asc' }, { volunteerId: 'asc' }],
      });

      return records.map(formatAttendance);
    },

    async getById(volunteerId: number, shiftId: number) {
      const record = await prisma.attendance.findUnique({
        where: {
          volunteerId_shiftId: { volunteerId, shiftId },
        },
        include: attendanceInclude,
      });

      return record ? formatAttendance(record) : null;
    },
  };
}
