import type { EventStatus, Prisma, PrismaClient, UserRole } from '@prisma/client';
import { badUserInput, conflict, forbidden, notFound, unauthenticated } from '../../lib/errors.js';
import { overlaps, shiftStartInstant, type DbShiftTime } from '../shifts/shifts.time.js';
import type { ScheduleServiceContext } from './apply.service.js';
import { formatScheduleRecord } from './schedules.mapper.js';
import { validateShiftId } from './schedules.validation.js';
import { createWaitlistRepository } from './waitlist.repository.js';

type Tx = Prisma.TransactionClient;

function requireRole(ctx: ScheduleServiceContext, role: UserRole) {
  if (!ctx.currentUser) throw unauthenticated();
  if (ctx.currentUser.role !== role) throw forbidden();
  return ctx.currentUser.userId;
}

function requireId(id: number, field: string) {
  if (!Number.isInteger(id) || id <= 0) throw badUserInput(`Invalid ${field} ID.`);
}

function open(status: EventStatus) {
  return status === 'UPCOMING' || status === 'IN_PROGRESS';
}

function notWaitlisted() {
  return conflict('The volunteer is not on this waitlist.', 'NOT_WAITLISTED');
}

export function createWaitlistService(
  prisma: PrismaClient,
  repository = createWaitlistRepository(prisma),
  { now = () => new Date() }: { now?: () => Date } = {},
) {
  async function requireActive(tx: Tx, volunteerId: number) {
    const user = await repository.findUserStatusInTransaction(tx, volunteerId);
    if (user?.role !== 'VOLUNTEER' || user.status !== 'ACTIVE') {
      throw forbidden('Active volunteer required.');
    }
  }

  async function asVolunteer<T>(
    ctx: ScheduleServiceContext,
    action: (tx: Tx, volunteerId: number) => Promise<T>,
  ) {
    const id = requireRole(ctx, 'VOLUNTEER');
    return prisma.$transaction(async (tx) => {
      await repository.lockUser(tx, id);
      await requireActive(tx, id);
      return action(tx, id);
    });
  }

  async function lockOpenShift(tx: Tx, shiftId: number, ownerId?: number) {
    await repository.lockShift(tx, shiftId);
    const shift = await repository.findShiftInTransaction(tx, shiftId);
    if (!shift) throw notFound('Shift not found.');
    if (ownerId !== undefined && shift.event.coordinatorId !== ownerId) {
      throw forbidden('Only the event coordinator can promote a volunteer.');
    }
    if (!open(shift.event.status)) throw notFound('Shift not found.');
    if (shiftStartInstant(shift) <= now()) {
      throw conflict('The shift has already started.', 'SHIFT_STARTED');
    }
    return shift;
  }

  async function checkOverlap(tx: Tx, volunteerId: number, shift: DbShiftTime) {
    const assigned = await repository.findActiveForVolunteerOnDate(
      tx,
      volunteerId,
      shift.shiftDate,
    );
    if (assigned.some((row) => overlaps(row.shift, shift))) {
      throw conflict('This shift overlaps another active signup.', 'TIME_OVERLAP');
    }
  }

  return {
    async joinShiftWaitlist(shiftId: number, ctx: ScheduleServiceContext) {
      validateShiftId(shiftId);
      return asVolunteer(ctx, async (tx, id) => {
        const shift = await lockOpenShift(tx, shiftId);
        const row = await repository.findSchedule(tx, id, shiftId);
        if (row?.isAssigned) throw conflict('Already assigned to this shift.', 'ALREADY_ASSIGNED');
        await checkOverlap(tx, id, shift);
        if (row?.waitlistedAt != null) return formatScheduleRecord(row);
        const [joined] = await repository.joinWaitlists(tx, id, [shiftId], now());
        return formatScheduleRecord(joined);
      });
    },

    async joinEventWaitlist(eventId: number, ctx: ScheduleServiceContext) {
      requireId(eventId, 'event');
      return asVolunteer(ctx, async (tx, id) => {
        const ids = await repository.lockEventShifts(tx, eventId);
        const event = await repository.findEvent(tx, eventId);
        if (!event || !open(event.status)) throw notFound('Event not found.');
        const candidates = await repository.findEventCandidates(tx, id, ids);
        const time = now();
        const future = candidates.filter((s) => shiftStartInstant(s) > time);
        if (!future.length) return [];
        const assigned = await repository.findAssignedOnDates(
          tx,
          id,
          future.map((s) => s.shiftDate),
        );
        const eligible = future.filter((s) => !assigned.some((row) => overlaps(row.shift, s)));
        if (!eligible.length) return [];
        const joined = await repository.joinWaitlists(
          tx,
          id,
          eligible.map((s) => s.id),
          time,
        );
        return joined.map(formatScheduleRecord);
      });
    },

    async leaveShiftWaitlist(shiftId: number, ctx: ScheduleServiceContext) {
      validateShiftId(shiftId);
      return asVolunteer(ctx, async (tx, id) => {
        await repository.lockShift(tx, shiftId);
        const row = await repository.findSchedule(tx, id, shiftId);
        if (!row) throw notFound('Schedule not found.');
        if (row.isAssigned || row.waitlistedAt == null) return formatScheduleRecord(row);
        const [left] = await repository.leaveWaitlists(tx, id, [shiftId]);
        if (!left) throw notFound('Schedule not found.');
        return formatScheduleRecord(left);
      });
    },

    async leaveEventWaitlist(eventId: number, ctx: ScheduleServiceContext) {
      requireId(eventId, 'event');
      return asVolunteer(ctx, async (tx, id) => {
        const ids = await repository.lockEventShifts(tx, eventId);
        if (!(await repository.findEvent(tx, eventId))) throw notFound('Event not found.');
        const left = await repository.leaveWaitlists(tx, id, ids);
        return left.map(formatScheduleRecord);
      });
    },

    async promoteFromWaitlist(shiftId: number, volunteerId: number, ctx: ScheduleServiceContext) {
      validateShiftId(shiftId);
      requireId(volunteerId, 'volunteer');
      const owner = requireRole(ctx, 'COORDINATOR');
      return prisma.$transaction(async (tx) => {
        await repository.lockUser(tx, volunteerId);
        const shift = await lockOpenShift(tx, shiftId, owner);
        const row = await repository.findSchedule(tx, volunteerId, shiftId);
        if (!row || row.isAssigned || row.waitlistedAt == null) throw notWaitlisted();
        await requireActive(tx, volunteerId);
        if ((await repository.countActive(tx, shiftId)) >= shift.quota) {
          throw conflict('The shift is full.', 'SHIFT_FULL');
        }
        await checkOverlap(tx, volunteerId, shift);
        const assigned = await repository.promote(tx, volunteerId, shiftId);
        if (!assigned) throw notWaitlisted();
        await repository.clearOverlappingWaitlists(tx, volunteerId, shift);
        return formatScheduleRecord(assigned);
      });
    },
  };
}
