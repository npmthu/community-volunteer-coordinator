import { ScheduleStatus, type PrismaClient } from '@prisma/client';
import type { AttendanceStatus, UserRole } from '../../generated/resolver-types.js';
import { badUserInput, conflict, notFound } from '../../lib/errors.js';

export interface AttendanceFilter {
  shiftId?: number | null;
  volunteerId?: number | null;
  status?: AttendanceStatus | null;
}

export interface CreateAttendanceDto {
  volunteerId: number;
  shiftId: number;
  status?: AttendanceStatus | null;
  checkinTime?: string | null;
}

export interface UpdateAttendanceDto {
  status?: AttendanceStatus | null;
  checkinTime?: string | null;
}

function parseCheckinTime(
  checkinTime: string | null | undefined,
  status: AttendanceStatus,
  existingCheckin: Date | null,
): Date | null {
  if (checkinTime !== undefined) {
    if (checkinTime === null || checkinTime.trim() === '') {
      return null;
    }
    const parsed = new Date(checkinTime);
    if (Number.isNaN(parsed.getTime())) {
      throw badUserInput('Invalid checkinTime format. Expected ISO date-time string.');
    }
    return parsed;
  }

  if (status === 'PRESENT') {
    return existingCheckin ?? new Date();
  }

  if (status === 'ABSENT' || status === 'PENDING') {
    return existingCheckin;
  }

  return existingCheckin;
}

function formatAttendance(record: {
  volunteerId: number;
  shiftId: number;
  checkinTime: Date | null;
  status: 'PENDING' | 'PRESENT' | 'ABSENT';
  schedule?: {
    volunteer?: {
      id: number;
      email: string;
      fullName: string;
      role: 'COORDINATOR' | 'VOLUNTEER';
    };
    shift?: {
      id: number;
      eventId: number;
      shiftName: string;
      shiftDate: Date;
      startTime: Date;
      endTime: Date;
      quota: number;
    };
  };
}) {
  return {
    volunteerId: record.volunteerId,
    shiftId: record.shiftId,
    checkinTime: record.checkinTime ? record.checkinTime.toISOString() : null,
    status: record.status as AttendanceStatus,
    volunteer: record.schedule?.volunteer
      ? {
          ...record.schedule.volunteer,
          role: record.schedule.volunteer.role as UserRole,
        }
      : undefined,
    shift: record.schedule?.shift
      ? {
          ...record.schedule.shift,
          shiftDate: record.schedule.shift.shiftDate.toISOString().split('T')[0] ?? '',
          startTime: record.schedule.shift.startTime.toISOString(),
          endTime: record.schedule.shift.endTime.toISOString(),
        }
      : undefined,
  };
}

const attendanceInclude = {
  schedule: {
    include: {
      volunteer: {
        select: { id: true, email: true, fullName: true, role: true },
      },
      shift: {
        select: {
          id: true,
          eventId: true,
          shiftName: true,
          shiftDate: true,
          startTime: true,
          endTime: true,
          quota: true,
        },
      },
    },
  },
} as const;

export function createAttendanceService(prisma: PrismaClient) {
  return {
    async list(filter?: AttendanceFilter) {
      const records = await prisma.attendance.findMany({
        where: {
          ...(filter?.shiftId != null ? { shiftId: filter.shiftId } : {}),
          ...(filter?.volunteerId != null ? { volunteerId: filter.volunteerId } : {}),
          ...(filter?.status != null ? { status: filter.status } : {}),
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

    async create(input: CreateAttendanceDto) {
      const [schedule, existing] = await Promise.all([
        prisma.schedule.findUnique({
          where: {
            volunteerId_shiftId: {
              volunteerId: input.volunteerId,
              shiftId: input.shiftId,
            },
          },
        }),
        prisma.attendance.findUnique({
          where: {
            volunteerId_shiftId: {
              volunteerId: input.volunteerId,
              shiftId: input.shiftId,
            },
          },
        }),
      ]);

      if (!schedule) {
        throw notFound('Schedule not found for this volunteer and shift.');
      }

      if (schedule.status !== ScheduleStatus.CONFIRMED) {
        throw badUserInput('Attendance can only be recorded for a confirmed schedule.');
      }

      if (existing) {
        throw conflict('Attendance record already exists for this volunteer and shift.');
      }

      const nextStatus = (input.status ?? 'PENDING') as AttendanceStatus;
      const checkinTime = parseCheckinTime(input.checkinTime, nextStatus, null);

      const created = await prisma.attendance.create({
        data: {
          volunteerId: input.volunteerId,
          shiftId: input.shiftId,
          status: nextStatus,
          checkinTime,
        },
        include: attendanceInclude,
      });

      return formatAttendance(created);
    },

    async update(volunteerId: number, shiftId: number, input: UpdateAttendanceDto) {
      const [existing, schedule] = await Promise.all([
        prisma.attendance.findUnique({
          where: {
            volunteerId_shiftId: { volunteerId, shiftId },
          },
        }),
        prisma.schedule.findUnique({
          where: {
            volunteerId_shiftId: { volunteerId, shiftId },
          },
        }),
      ]);

      if (!existing) {
        throw notFound('Attendance record not found.');
      }
      if (schedule?.status !== ScheduleStatus.CONFIRMED) {
        throw badUserInput('Attendance can only be recorded for a confirmed schedule.');
      }

      const nextStatus = (input.status ?? existing.status) as AttendanceStatus;
      const checkinTime = parseCheckinTime(input.checkinTime, nextStatus, existing.checkinTime);

      const updated = await prisma.attendance.update({
        where: {
          volunteerId_shiftId: { volunteerId, shiftId },
        },
        data: {
          status: nextStatus,
          checkinTime,
        },
        include: attendanceInclude,
      });

      return formatAttendance(updated);
    },

    async delete(volunteerId: number, shiftId: number) {
      const existing = await prisma.attendance.findUnique({
        where: {
          volunteerId_shiftId: { volunteerId, shiftId },
        },
      });

      if (!existing) {
        throw notFound('Attendance record not found.');
      }

      await prisma.attendance.delete({
        where: {
          volunteerId_shiftId: { volunteerId, shiftId },
        },
      });

      return true;
    },
  };
}
