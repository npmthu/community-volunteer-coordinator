import { EventStatus, UserStatus, type PrismaClient, type UserRole } from '@prisma/client';
import { conflict, forbidden, notFound, unauthenticated } from '../../lib/errors.js';
import { overlaps, shiftStartInstant } from '../shifts/shifts.time.js';
import { formatScheduleRecord } from './schedules.mapper.js';
import { createSchedulesRepository } from './schedules.repository.js';
import { validateCancelNote, validateShiftId } from './schedules.validation.js';
import { createNotificationsService } from '../notifications/notifications.service.js';

export type MyShiftsFilter = 'UPCOMING' | 'PAST' | 'ALL';

export interface ScheduleServiceContext {
  currentUser: { userId: number; role: UserRole } | null;
}

export interface ScheduleServiceOptions {
  now?: () => Date;
  cancelDeadlineHours?: number;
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

  function requireEligibleShift<T extends Awaited<ReturnType<typeof repository.findShift>>>(
    shift: T,
  ): NonNullable<T> {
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
      const validShiftId = validateShiftId(shiftId);
      const user = await requireActiveVolunteer(ctx);
      const shiftMeta = requireEligibleShift(await repository.findShift(validShiftId));

      const schedule = await prisma.$transaction(async (tx) => {
        await repository.lockUser(tx, user.userId);
        const status = await repository.findUserStatusInTransaction(tx, user.userId);
        if (!status || status.status !== UserStatus.ACTIVE) {
          throw forbidden('Active volunteer required.');
        }
        await repository.lockShift(tx, validShiftId);
        const shift = requireEligibleShift(
          await repository.findShiftInTransaction(tx, validShiftId),
        );
        const existing = await repository.findSchedule(tx, user.userId, validShiftId);
        if (existing?.isAssigned) return existing;

        const requiredSkillIds = (shift.shiftSkills ?? []).map((item) => item.skillId);
        if (requiredSkillIds.length > 0) {
          const volunteerSkillIds = new Set(
            await repository.findVolunteerSkillIdsInTransaction(tx, user.userId),
          );
          const hasAtLeastOneSkill = requiredSkillIds.some((skillId) =>
            volunteerSkillIds.has(skillId),
          );
          if (!hasAtLeastOneSkill) {
            throw conflict(
              'You must have at least one required skill to apply for this shift.',
              'MISSING_REQUIRED_SKILL',
            );
          }
        }

        if ((await repository.countActive(tx, validShiftId)) >= shift.quota) {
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
        const assigned = await repository.activateOrCreate(tx, user.userId, validShiftId);
        await repository.clearOverlappingWaitlists(tx, user.userId, shift);
        return assigned;
      });
      try {
        if (typeof prisma.event?.findUnique === 'function') {
          const event = await prisma.event.findUnique({
            where: { id: shiftMeta.eventId },
            select: { id: true, coordinatorId: true, title: true },
          });
          if (event?.coordinatorId) {
            await createNotificationsService(prisma).createCoordinatorNotification({
              eventId: event.id,
              coordinatorId: event.coordinatorId,
              recipientIds: [event.coordinatorId],
              subject: `New shift application #${validShiftId}`,
              message: `Volunteer #${user.userId} applied for shift #${validShiftId} in "${event.title}".`,
              type: 'BEFORE_EVENT',
            });
          }
        }
      } catch (error) {
        console.warn('[notifications] failed to notify coordinator on shift sign-up:', error);
      }
      return formatScheduleRecord(schedule);
    },

    async cancelSignup(
      shiftId: number,
      note: string | null | undefined,
      ctx: ScheduleServiceContext,
    ) {
      const validShiftId = validateShiftId(shiftId);
      const validNote = validateCancelNote(note);
      const user = await requireActiveVolunteer(ctx);

      const schedule = await prisma.$transaction(async (tx) => {
        await repository.lockUser(tx, user.userId);
        const status = await repository.findUserStatusInTransaction(tx, user.userId);
        if (!status || status.status !== UserStatus.ACTIVE) {
          throw forbidden('Active volunteer required.');
        }
        await repository.lockShift(tx, validShiftId);
        const existing = await repository.findSchedule(tx, user.userId, validShiftId);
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
        if (await repository.hasAttendanceInTransaction(tx, user.userId, validShiftId)) {
          throw conflict('Attendance has already been recorded.', 'HAS_ATTENDANCE');
        }
        return repository.deactivate(tx, user.userId, validShiftId, validNote);
      });

      return formatScheduleRecord(schedule);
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
        .map(formatScheduleRecord);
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
