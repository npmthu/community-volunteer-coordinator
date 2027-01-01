import type { AttendanceStatus, UserRole } from '../../generated/resolver-types.js';

export function formatAttendance(record: {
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

export const attendanceInclude = {
  schedule: {
    include: {
      volunteer: {
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
        },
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
