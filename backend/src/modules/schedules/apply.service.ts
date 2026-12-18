import {
  ApplicationMode,
  EventStatus,
  ScheduleStatus,
  UserStatus,
  type PrismaClient,
  type UserRole,
} from '@prisma/client';
import { conflict, forbidden, notFound, unauthenticated } from '../../lib/errors.js';
import { checkEligibility } from '../schedule-planning/planning.eligibility.js';
import type { PlanShift } from '../schedule-planning/planning.types.js';
import { overlaps, shiftEndInstant, shiftStartInstant } from '../shifts/shifts.time.js';
import { formatScheduleRecord } from './schedules.mapper.js';
import { MAX_ACTIVE_SCHEDULES_PER_EVENT } from './schedules.constants.js';
import { createSchedulesRepository } from './schedules.repository.js';
import { validateCancelNote, validateShiftId } from './schedules.validation.js';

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
    if (!dbUser || dbUser.status !== UserStatus.ACTIVE) {
      throw forbidden('Active volunteer required.');
    }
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
    if (shiftStartInstant(shift) <= now()) {
      throw conflict('The shift has already started.', 'SHIFT_STARTED');
    }
    return shift;
  }

  function toPlanShift(
    shift: NonNullable<Awaited<ReturnType<typeof repository.findShift>>>,
    requiredSkillIds: number[],
  ): PlanShift {
    return {
      id: shift.id,
      eventId: shift.eventId,
      startsAt: shiftStartInstant(shift),
      endsAt: shiftEndInstant(shift),
      quota: shift.quota,
      requiredSkillIds,
      expRequired: shift.expRequired,
    };
  }

  async function getEligibilityIssues(
    client: Parameters<typeof repository.loadEligibility>[0],
    userId: number,
    shift: NonNullable<Awaited<ReturnType<typeof repository.findShift>>>,
  ) {
    const eligibility = await repository.loadEligibility(client, userId, shift.id);
    const issues = checkEligibility(
      {
        id: userId,
        active: true,
        skillIds: eligibility.skillIds,
        attendedCount: eligibility.attendedCount,
      },
      toPlanShift(shift, eligibility.requiredSkillIds),
    );
    return issues;
  }

  function formatEligibilityWarnings(issues: ReturnType<typeof checkEligibility>) {
    return issues.flatMap((issue) => {
      if (issue.code === 'MISSING_SKILLS') {
        return issue.skillIds.map(
          (skillId) => `This shift requires skill ${skillId}; the coordinator decides.`,
        );
      }
      if (issue.code === 'NO_EXPERIENCE') {
        return ['This shift requires prior experience; the coordinator decides.'];
      }
      return [];
    });
  }

  function rejectIneligible(issues: ReturnType<typeof checkEligibility>): void {
    if (issues.length > 0) {
      const skills = issues.find((issue) => issue.code === 'MISSING_SKILLS');
      const facts = [
        ...(skills?.code === 'MISSING_SKILLS'
          ? [`missing skills: ${skills.skillIds.join(', ')}`]
          : []),
        ...(issues.some((issue) => issue.code === 'NO_EXPERIENCE')
          ? ['no PRESENT attendance']
          : []),
      ];
      throw conflict(
        `Volunteer is not eligible for this shift (${facts.join('; ')}).`,
        'INELIGIBLE',
      );
    }
  }

  return {
    async signUpForShift(shiftId: number, ctx: ScheduleServiceContext) {
      const validShiftId = validateShiftId(shiftId);
      const user = await requireActiveVolunteer(ctx);
      const shift = requireEligibleShift(await repository.findShift(validShiftId));
      const initialIssues = await getEligibilityIssues(prisma, user.userId, shift);
      if (shift.event.applicationMode !== ApplicationMode.REVIEW) rejectIneligible(initialIssues);

      const result = await prisma.$transaction(async (tx) => {
        await repository.lockUser(tx, user.userId);
        const status = await repository.findUserStatusInTransaction(tx, user.userId);
        if (!status || status.status !== UserStatus.ACTIVE) {
          throw forbidden('Active volunteer required.');
        }
        await repository.lockShift(tx, validShiftId);
        const lockedShift = requireEligibleShift(
          await repository.findShiftInTransaction(tx, validShiftId),
        );
        const eligibilityIssues = await getEligibilityIssues(tx, user.userId, lockedShift);
        if (lockedShift.event.applicationMode !== ApplicationMode.REVIEW) {
          rejectIneligible(eligibilityIssues);
        }

        const existing = await repository.findSchedule(tx, user.userId, validShiftId);
        if (
          existing?.status === ScheduleStatus.CONFIRMED ||
          existing?.status === ScheduleStatus.PENDING ||
          existing?.status === ScheduleStatus.WAITLISTED
        ) {
          return { schedule: existing, warnings: formatEligibilityWarnings(eligibilityIssues) };
        }

        if (lockedShift.event.applicationMode === ApplicationMode.REVIEW) {
          const activeCount = await repository.countActiveForVolunteerInEvent(
            tx,
            user.userId,
            lockedShift.eventId,
          );
          if (activeCount >= MAX_ACTIVE_SCHEDULES_PER_EVENT) {
            throw conflict(
              `A volunteer can have at most ${MAX_ACTIVE_SCHEDULES_PER_EVENT} active schedules per event.`,
              'MAX_ACTIVE_SCHEDULES',
            );
          }
          return {
            schedule: await repository.activateOrCreate(
              tx,
              user.userId,
              validShiftId,
              ScheduleStatus.PENDING,
            ),
            warnings: formatEligibilityWarnings(eligibilityIssues),
          };
        }

        if ((await repository.countActive(tx, validShiftId)) >= lockedShift.quota) {
          throw conflict('The shift is full.', 'SHIFT_FULL');
        }
        const sameDay = await repository.findActiveForVolunteerOnDate(
          tx,
          user.userId,
          lockedShift.shiftDate,
        );
        if (sameDay.some((entry) => overlaps(entry.shift, lockedShift))) {
          throw conflict('This shift overlaps another active signup.', 'TIME_OVERLAP');
        }
        return {
          schedule: await repository.activateOrCreate(
            tx,
            user.userId,
            validShiftId,
            ScheduleStatus.CONFIRMED,
          ),
          warnings: [],
        };
      });

      return formatScheduleRecord(result.schedule, result.warnings);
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
        if (existing.status === ScheduleStatus.CANCELLED) return existing;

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
        .map((schedule) => formatScheduleRecord(schedule));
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
