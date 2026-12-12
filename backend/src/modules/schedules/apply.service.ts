import { EventStatus, UserStatus, type PrismaClient, type UserRole } from '@prisma/client';
import {
  AttendanceStatus as GraphQLAttendanceStatus,
  EventStatus as GraphQLEventStatus,
} from '../../generated/resolver-types.js';
import { conflict, forbidden, notFound, unauthenticated } from '../../lib/errors.js';
import { fromDbDate, fromDbTime, overlaps, shiftStartInstant } from '../shifts/shifts.time.js';
import { createSchedulesRepository } from './schedules.repository.js';

export type MyShiftsFilter = 'UPCOMING' | 'PAST' | 'ALL';

export interface ScheduleServiceContext {
  currentUser: { userId: number; role: UserRole } | null;
}

export interface ScheduleServiceOptions {
  now?: () => Date;
  cancelDeadlineHours?: number;
}

function formatSchedule(record: {
  volunteerId: number;
  shiftId: number;
  isAssigned: boolean;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  shift: {
    id: number;
    eventId: number;
    shiftName: string;
    shiftDate: Date;
    startTime: Date;
    endTime: Date;
    quota: number;
    event: { id: number; title: string; status: EventStatus };
  };
  attendance: { status: 'PENDING' | 'PRESENT' | 'ABSENT' } | null;
}) {
  const attendanceStatus = record.attendance
    ? {
        PENDING: GraphQLAttendanceStatus.Pending,
        PRESENT: GraphQLAttendanceStatus.Present,
        ABSENT: GraphQLAttendanceStatus.Absent,
      }[record.attendance.status]
    : null;
  const eventStatus = {
    DRAFT: GraphQLEventStatus.Draft,
    UPCOMING: GraphQLEventStatus.Upcoming,
    IN_PROGRESS: GraphQLEventStatus.InProgress,
    COMPLETED: GraphQLEventStatus.Completed,
    CANCELLED: GraphQLEventStatus.Cancelled,
  }[record.shift.event.status];
  return {
    volunteerId: record.volunteerId,
    shiftId: record.shiftId,
    isAssigned: record.isAssigned,
    notes: record.notes,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    attendanceStatus,
    shift: {
      id: record.shift.id,
      eventId: record.shift.eventId,
      shiftName: record.shift.shiftName,
      shiftDate: fromDbDate(record.shift.shiftDate),
      startTime: fromDbTime(record.shift.startTime),
      endTime: fromDbTime(record.shift.endTime),
      quota: record.shift.quota,
      event: { ...record.shift.event, status: eventStatus },
    },
  };
}

export function createApplyService(
  prisma: PrismaClient,
  repository = createSchedulesRepository(prisma),
  options: ScheduleServiceOptions = {},
) {
  const now = options.now ?? (() => new Date());
  const cancelDeadlineHours = options.cancelDeadlineHours ?? readCancelDeadlineHours();

  function requireVolunteer(ctx: ScheduleServiceContext) {
    if (!ctx.currentUser) throw unauthenticated();
    if (ctx.currentUser.role !== 'VOLUNTEER') throw forbidden('Volunteer role required.');
    return ctx.currentUser;
  }

  async function requireActiveVolunteer(ctx: ScheduleServiceContext) {
    const user = requireVolunteer(ctx);
    const dbUser = await repository.findUserStatus(user.userId);
    if (!dbUser || dbUser.status !== UserStatus.ACTIVE)
      throw forbidden('Active volunteer required.');
    return user;
  }

  function requireEligibleShift(shift: Awaited<ReturnType<typeof repository.findShift>>) {
    if (!shift) throw notFound('Shift not found.');
    if (
      shift.event.status !== EventStatus.UPCOMING &&
      shift.event.status !== EventStatus.IN_PROGRESS
    ) {
      throw notFound('Shift not found.');
    }
    if (shiftStartInstant(shift) <= now())
      throw conflict('The shift has already started.', 'SHIFT_STARTED');
    return shift;
  }

  return {
    async signUpForShift(shiftId: number, ctx: ScheduleServiceContext) {
      const user = await requireActiveVolunteer(ctx);
      requireEligibleShift(await repository.findShift(shiftId));

      const schedule = await prisma.$transaction(async (tx) => {
        await repository.lockUser(tx, user.userId);
        const status = await repository.findUserStatusInTransaction(tx, user.userId);
        if (!status || status.status !== UserStatus.ACTIVE) {
          throw forbidden('Active volunteer required.');
        }
        await repository.lockShift(tx, shiftId);
        const shift = requireEligibleShift(await repository.findShiftInTransaction(tx, shiftId));
        const existing = await repository.findSchedule(tx, user.userId, shiftId);
        if (existing?.isAssigned) return existing;

        if ((await repository.countActive(tx, shiftId)) >= shift.quota) {
          throw conflict('The shift is full.', 'SHIFT_FULL');
        }
        const sameDay = await repository.findActiveForVolunteerOnDate(
          tx,
          user.userId,
          shift.shiftDate,
        );
        if (sameDay.some((entry) => overlaps(entry.shift, shift))) {
          throw conflict('This shift overlaps another active signup.', 'TIME_OVERLAP');
        }
        return repository.activateOrCreate(tx, user.userId, shiftId);
      });

      return formatSchedule(schedule);
    },

    async cancelSignup(
      shiftId: number,
      note: string | null | undefined,
      ctx: ScheduleServiceContext,
    ) {
      const user = await requireActiveVolunteer(ctx);

      const schedule = await prisma.$transaction(async (tx) => {
        await repository.lockUser(tx, user.userId);
        const status = await repository.findUserStatusInTransaction(tx, user.userId);
        if (!status || status.status !== UserStatus.ACTIVE) {
          throw forbidden('Active volunteer required.');
        }
        await repository.lockShift(tx, shiftId);
        const existing = await repository.findSchedule(tx, user.userId, shiftId);
        if (!existing) throw notFound('Signup not found.');
        if (!existing.isAssigned) return existing;

        const shiftStart = shiftStartInstant(existing.shift);
        const currentTime = now();
        if (shiftStart <= currentTime) {
          throw conflict('The cancellation deadline has passed.', 'TOO_LATE_TO_CANCEL');
        }
        if (shiftStart.getTime() - currentTime.getTime() <= cancelDeadlineHours * 60 * 60 * 1000) {
          throw conflict('The cancellation deadline has passed.', 'TOO_LATE_TO_CANCEL');
        }
        if (await repository.hasAttendanceInTransaction(tx, user.userId, shiftId)) {
          throw conflict('Attendance has already been recorded.', 'HAS_ATTENDANCE');
        }
        return repository.deactivate(tx, user.userId, shiftId, note ?? null);
      });

      return formatSchedule(schedule);
    },

    async myShifts(when: MyShiftsFilter | null | undefined, ctx: ScheduleServiceContext) {
      const user = await requireActiveVolunteer(ctx);
      const filter = when ?? 'UPCOMING';
      const currentTime = now().getTime();
      const schedules = await repository.listByVolunteer(user.userId);
      return schedules
        .filter((schedule) => {
          const startTime = shiftStartInstant(schedule.shift).getTime();
          if (filter === 'UPCOMING') return startTime > currentTime;
          if (filter === 'PAST') return startTime <= currentTime;
          return true;
        })
        .sort((a, b) => shiftStartInstant(a.shift).getTime() - shiftStartInstant(b.shift).getTime())
        .map(formatSchedule);
    },
  };
}

function readCancelDeadlineHours(): number {
  const value = process.env.CANCEL_DEADLINE_HOURS;
  if (value === undefined || value.trim() === '') return 24;
  const hours = Number(value);
  if (!Number.isFinite(hours) || hours < 0) {
    throw new Error('CANCEL_DEADLINE_HOURS must be a non-negative number.');
  }
  return hours;
}
