import {
  ApplicationMode,
  EventStatus,
  UserRole,
  UserStatus,
  type Prisma,
  type PrismaClient,
  type ScheduleStatus as DbScheduleStatus,
} from '@prisma/client';
import { badUserInput, forbidden, notFound } from '../../lib/errors.js';
import { shiftEndInstant, shiftStartInstant } from '../shifts/shifts.time.js';
import { createSchedulesRepository } from '../schedules/schedules.repository.js';
import { planSchedules } from './planSchedules.js';
import { validateDecisions } from './validateDecisions.js';
import type {
  DecisionViolationCode,
  PlanChange,
  PlanInput,
  PlanResult,
  PlanSchedule,
  PlanShift,
  PlanVolunteer,
} from './planning.types.js';

export interface PlanningActor {
  userId: number;
  role: UserRole;
}

export interface SubmittedDecision {
  volunteerId: number;
  shiftId: number;
  from: DbScheduleStatus;
  to: DbScheduleStatus;
}

export interface SchedulePlanningOptions {
  now?: () => Date;
}

type DbClient = PrismaClient | Prisma.TransactionClient;

export function createSchedulePlanningService(
  prisma: PrismaClient,
  options: SchedulePlanningOptions = {},
) {
  const now = options.now ?? (() => new Date());
  const repository = createSchedulesRepository(prisma);

  async function loadSnapshot(client: DbClient, eventId: number, actor: PlanningActor) {
    const event = await client.event.findUnique({ where: { id: eventId } });
    if (!event) throw notFound(`Event with id ${eventId} was not found.`);
    if (event.coordinatorId !== actor.userId) {
      throw forbidden('Only the event coordinator can plan this event.');
    }
    if (
      event.applicationMode !== ApplicationMode.REVIEW ||
      (event.status !== EventStatus.UPCOMING && event.status !== EventStatus.IN_PROGRESS)
    ) {
      throw badUserInput(
        'Planning is only available for active REVIEW events.',
        'PLANNING_UNAVAILABLE',
      );
    }

    const shiftRows = await client.shift.findMany({
      where: { eventId },
      include: { shiftSkills: { select: { skillId: true } } },
      orderBy: { id: 'asc' },
    });
    const shifts: PlanShift[] = shiftRows.map((shift) => ({
      id: shift.id,
      eventId: shift.eventId,
      startsAt: shiftStartInstant(shift),
      endsAt: shiftEndInstant(shift),
      quota: shift.quota,
      requiredSkillIds: shift.shiftSkills.map((skill) => skill.skillId).sort((a, b) => a - b),
      expRequired: shift.expRequired,
    }));

    const scheduleRows = await client.schedule.findMany({
      where: { shift: { eventId } },
      orderBy: [{ appliedAt: 'asc' }, { volunteerId: 'asc' }, { shiftId: 'asc' }],
    });
    const schedules: PlanSchedule[] = scheduleRows.map((schedule) => ({
      volunteerId: schedule.volunteerId,
      shiftId: schedule.shiftId,
      status: schedule.status,
      appliedAt: schedule.appliedAt,
    }));

    const users = await client.user.findMany({
      where: { role: UserRole.VOLUNTEER },
      select: { id: true, status: true, volunteerSkills: { select: { skillId: true } } },
      orderBy: { id: 'asc' },
    });
    const presentCounts = await client.attendance.groupBy({
      by: ['volunteerId'],
      where: { status: 'PRESENT' },
      _count: { _all: true },
    });
    const presentByVolunteer = new Map(
      presentCounts.map((row) => [row.volunteerId, row._count._all]),
    );
    const volunteers: PlanVolunteer[] = users.map((user) => ({
      id: user.id,
      active: user.status === UserStatus.ACTIVE,
      skillIds: user.volunteerSkills.map((skill) => skill.skillId).sort((a, b) => a - b),
      attendedCount: presentByVolunteer.get(user.id) ?? 0,
    }));

    const externalRows = await client.schedule.findMany({
      where: { status: 'CONFIRMED', shift: { eventId: { not: eventId } } },
      include: { shift: true },
      orderBy: [{ volunteerId: 'asc' }, { shiftId: 'asc' }],
    });

    const input: PlanInput = {
      now: now(),
      shifts,
      volunteers,
      schedules,
      externalConfirmed: externalRows.map((schedule) => ({
        volunteerId: schedule.volunteerId,
        startsAt: shiftStartInstant(schedule.shift),
        endsAt: shiftEndInstant(schedule.shift),
      })),
    };

    return input;
  }

  function normalize(submitted: SubmittedDecision[]): {
    changes: PlanChange[];
    volunteerIds: number[];
    shiftIds: number[];
  } {
    const changes = submitted.map((decision) => ({
      volunteerId: decision.volunteerId,
      shiftId: decision.shiftId,
      from: decision.from,
      to: decision.to,
      reasonCode:
        decision.to === 'CANCELLED'
          ? ('COORDINATOR_REVIEW' as const)
          : decision.from === 'WAITLISTED' && decision.to === 'CONFIRMED'
            ? ('PROMOTED_FROM_WAITLIST' as const)
            : ('FIRST_COME' as const),
    }));

    return {
      changes,
      volunteerIds: [...new Set(changes.map((change) => change.volunteerId))],
      shiftIds: [...new Set(changes.map((change) => change.shiftId))],
    };
  }

  function rejectInvalidPlan(code: DecisionViolationCode): never {
    throw badUserInput('Schedule plan is stale or violates scheduling rules.', code);
  }

  function summarizeApplied(input: PlanInput, changes: PlanChange[]): PlanResult {
    const plannedReasons = new Map(
      planSchedules(input).changes.map((change) => [
        `${change.volunteerId}:${change.shiftId}`,
        change,
      ]),
    );
    const reportedChanges = changes.map((change) => {
      if (change.to === 'CANCELLED') {
        return { ...change, reasonCode: 'COORDINATOR_REVIEW' as const };
      }
      if (change.to !== 'WAITLISTED') return change;

      const planned = plannedReasons.get(`${change.volunteerId}:${change.shiftId}`);
      return {
        ...change,
        reasonCode:
          planned?.to === 'WAITLISTED' ? planned.reasonCode : ('COORDINATOR_REVIEW' as const),
      };
    });
    const consideredShiftIds = new Set(
      input.shifts.filter((shift) => shift.startsAt > input.now).map((shift) => shift.id),
    );
    const plannableKeys = new Set(
      input.schedules
        .filter(
          (schedule) =>
            consideredShiftIds.has(schedule.shiftId) &&
            (schedule.status === 'PENDING' || schedule.status === 'WAITLISTED'),
        )
        .map((schedule) => `${schedule.volunteerId}:${schedule.shiftId}`),
    );
    const appliedKeys = new Set(
      reportedChanges.map((change) => `${change.volunteerId}:${change.shiftId}`),
    );

    return {
      changes: reportedChanges,
      issues: [],
      metrics: {
        shiftsConsidered: consideredShiftIds.size,
        confirmed: reportedChanges.filter((change) => change.to === 'CONFIRMED').length,
        waitlisted: reportedChanges.filter((change) => change.to === 'WAITLISTED').length,
        undecided: [...plannableKeys].filter((key) => !appliedKeys.has(key)).length,
        issues: 0,
      },
    };
  }

  return {
    async plan(eventId: number, actor: PlanningActor): Promise<PlanResult> {
      const input = await loadSnapshot(prisma, eventId, actor);
      return planSchedules(input);
    },

    async apply(
      eventId: number,
      submitted: SubmittedDecision[],
      actor: PlanningActor,
    ): Promise<PlanResult> {
      return prisma.$transaction(async (tx) => {
        const ids = normalize(submitted);
        await repository.lockUsers(tx, ids.volunteerIds);
        await repository.lockShifts(tx, ids.shiftIds);

        const input = await loadSnapshot(tx, eventId, actor);
        const { changes } = ids;
        const validation = validateDecisions(input, changes);
        if (!validation.valid) rejectInvalidPlan(validation.violations[0].code);

        for (const change of changes) {
          await repository.setPlanningStatus(
            tx,
            change.volunteerId,
            change.shiftId,
            change.to as DbScheduleStatus,
          );
        }

        return summarizeApplied(input, changes);
      });
    },
  };
}
