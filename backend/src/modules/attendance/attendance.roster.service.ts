import type { PrismaClient } from '@prisma/client';
import { formatAttendance } from './attendance.mapper.js';
import { createAttendanceRepository } from './attendance.repository.js';
import { resolveAttendanceStatus } from './attendance.status.js';

export function createAttendanceRosterService(
  prisma: PrismaClient,
  now: () => Date = () => new Date(),
) {
  const repository = createAttendanceRepository(prisma);

  return {
    async list(
      coordinatorId: number,
      filter?: {
        eventId?: number | null;
        shiftId?: number | null;
      },
    ) {
      const schedules = await repository.findRoster({
        coordinatorId,
        eventId: filter?.eventId,
        shiftId: filter?.shiftId,
      });

      const currentTime = now();

      return schedules.map((schedule) => {
        const status = resolveAttendanceStatus(
          schedule.attendance?.status,
          schedule.shift,
          currentTime,
        );

        const formatted = formatAttendance({
          volunteerId: schedule.volunteerId,
          shiftId: schedule.shiftId,
          checkinTime: schedule.attendance?.checkinTime ?? null,
          status,
          schedule,
        });

        return {
          ...formatted,
          volunteer: formatted.volunteer!,
          shift: formatted.shift!,
          eventTitle: schedule.shift.event.title,
          hasAttendanceRecord: schedule.attendance !== null,
        };
      });
    },
  };
}
