import type { AttendanceStatus, EventStatus, UserRole } from '@prisma/client';
import {
  AttendanceStatus as GraphQLAttendanceStatus,
  EventStatus as GraphQLEventStatus,
  ScheduleState,
  UserRole as GraphQLUserRole,
} from '../../generated/resolver-types.js';
import { fromDbDate, fromDbTime } from '../shifts/shifts.time.js';

const attendanceStatusMap: Record<AttendanceStatus, GraphQLAttendanceStatus> = {
  PENDING: GraphQLAttendanceStatus.Pending,
  PRESENT: GraphQLAttendanceStatus.Present,
  ABSENT: GraphQLAttendanceStatus.Absent,
};

const eventStatusMap: Record<EventStatus, GraphQLEventStatus> = {
  DRAFT: GraphQLEventStatus.Draft,
  UPCOMING: GraphQLEventStatus.Upcoming,
  IN_PROGRESS: GraphQLEventStatus.InProgress,
  COMPLETED: GraphQLEventStatus.Completed,
  CANCELLED: GraphQLEventStatus.Cancelled,
};

const userRoleMap: Record<UserRole, GraphQLUserRole> = {
  COORDINATOR: GraphQLUserRole.Coordinator,
  VOLUNTEER: GraphQLUserRole.Volunteer,
};

export interface ScheduleRecordInput {
  volunteerId: number;
  shiftId: number;
  isAssigned: boolean;
  waitlistedAt: Date | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  volunteer?: {
    id: number;
    email: string;
    fullName: string;
    role: UserRole;
    isEmailVerified?: boolean;
  } | null;
  shift?: {
    id: number;
    eventId: number;
    shiftName: string;
    shiftDate: Date;
    startTime: Date;
    endTime: Date;
    quota: number;
    event?: { id: number; title: string; status: EventStatus } | null;
  } | null;
  attendance?: { status: AttendanceStatus } | null;
}

/**
 * Formats a Prisma schedule record into the GraphQL Schedule representation.
 */
export function formatScheduleRecord(record: ScheduleRecordInput) {
  return {
    volunteerId: record.volunteerId,
    shiftId: record.shiftId,
    isAssigned: record.isAssigned,
    state: record.isAssigned
      ? ScheduleState.Assigned
      : record.waitlistedAt != null
        ? ScheduleState.Waitlisted
        : ScheduleState.Inactive,
    notes: record.notes,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    attendanceStatus: record.attendance ? attendanceStatusMap[record.attendance.status] : null,
    ...(record.volunteer
      ? {
          volunteer: {
            ...record.volunteer,
            role: userRoleMap[record.volunteer.role],
            isEmailVerified: record.volunteer.isEmailVerified ?? false,
          },
        }
      : {}),
    ...(record.shift
      ? {
          shift: {
            id: record.shift.id,
            eventId: record.shift.eventId,
            shiftName: record.shift.shiftName,
            shiftDate: fromDbDate(record.shift.shiftDate),
            startTime: fromDbTime(record.shift.startTime),
            endTime: fromDbTime(record.shift.endTime),
            quota: record.shift.quota,
            event: record.shift.event
              ? {
                  id: record.shift.event.id,
                  title: record.shift.event.title,
                  status: eventStatusMap[record.shift.event.status],
                }
              : null,
          },
        }
      : {}),
  };
}
