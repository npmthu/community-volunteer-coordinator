import type { Prisma, PrismaClient } from '@prisma/client';
import { badUserInput, conflict, notFound } from '../../lib/errors.js';
import { formatScheduleRecord } from './schedules.mapper.js';
import { createSchedulesRepository, scheduleReadInclude } from './schedules.repository.js';

export interface ScheduleFilter {
  shiftId?: number | null;
  volunteerId?: number | null;
  isAssigned?: boolean | null;
}

export interface CreateScheduleDto {
  volunteerId: number;
  shiftId: number;
  isAssigned?: boolean | null;
  notes?: string | null;
}

export interface UpdateScheduleDto {
  isAssigned?: boolean | null;
  notes?: string | null;
}

function assertEventCanModifySchedule(eventStatus: string) {
  if (eventStatus === 'COMPLETED' || eventStatus === 'CANCELLED') {
    throw badUserInput(`Cannot modify schedules for a ${eventStatus.toLowerCase()} event`);
  }
  if (eventStatus === 'DRAFT') {
    throw badUserInput('Cannot schedule volunteers for a draft event');
  }
}

export function createSchedulesService(prisma: PrismaClient) {
  const repository = createSchedulesRepository(prisma);

  function withScheduleLocks<T>(
    volunteerId: number,
    shiftId: number,
    write: (tx: Prisma.TransactionClient) => Promise<T>,
  ) {
    return prisma.$transaction(async (tx) => {
      await repository.lockUser(tx, volunteerId);
      await repository.lockShift(tx, shiftId);
      return write(tx);
    });
  }

  return {
    async list(filter?: ScheduleFilter) {
      const records = await prisma.schedule.findMany({
        where: {
          ...(filter?.shiftId != null ? { shiftId: filter.shiftId } : {}),
          ...(filter?.volunteerId != null ? { volunteerId: filter.volunteerId } : {}),
          ...(filter?.isAssigned != null ? { isAssigned: filter.isAssigned } : {}),
        },
        include: scheduleReadInclude,
        orderBy: [{ createdAt: 'desc' }, { updatedAt: 'desc' }],
      });

      return records.map(formatScheduleRecord);
    },

    async getById(volunteerId: number, shiftId: number) {
      const record = await prisma.schedule.findUnique({
        where: {
          volunteerId_shiftId: { volunteerId, shiftId },
        },
        include: scheduleReadInclude,
      });

      return record ? formatScheduleRecord(record) : null;
    },

    async create(input: CreateScheduleDto) {
      const { volunteerId, shiftId } = input;
      return withScheduleLocks(volunteerId, shiftId, async (tx) => {
        const volunteer = await repository.findUserStatusInTransaction(tx, volunteerId);
        if (!volunteer) throw notFound('Volunteer not found');
        if (volunteer.role !== 'VOLUNTEER') {
          throw badUserInput('Only users with VOLUNTEER role can be scheduled');
        }

        const shift = await repository.findShiftInTransaction(tx, shiftId);
        if (!shift) throw notFound('Shift not found');
        assertEventCanModifySchedule(shift.event.status);
        if (await repository.findSchedule(tx, volunteerId, shiftId)) {
          throw conflict('Volunteer is already scheduled for this shift');
        }

        const willAssign = input.isAssigned ?? true;
        if (willAssign && (await repository.countActive(tx, shiftId)) >= shift.quota) {
          throw badUserInput('Shift has reached maximum volunteer quota');
        }

        const created = await repository.createSchedule(tx, {
          volunteerId,
          shiftId,
          isAssigned: willAssign,
          notes: input.notes ?? null,
        });
        if (willAssign) await repository.clearOverlappingWaitlists(tx, volunteerId, shift);
        return formatScheduleRecord(created);
      });
    },

    async update(volunteerId: number, shiftId: number, input: UpdateScheduleDto) {
      return withScheduleLocks(volunteerId, shiftId, async (tx) => {
        const existing = await repository.findSchedule(tx, volunteerId, shiftId);
        if (!existing) throw notFound('Schedule not found');
        assertEventCanModifySchedule(existing.shift.event.status);

        const assigning = input.isAssigned === true && !existing.isAssigned;
        if (assigning && existing.waitlistedAt != null) {
          throw conflict('Use Promote to assign a waitlisted volunteer.', 'USE_PROMOTE');
        }
        if (assigning && (await repository.countActive(tx, shiftId)) >= existing.shift.quota) {
          throw badUserInput('Shift has reached maximum volunteer quota');
        }

        const updated = await repository.updateSchedule(tx, volunteerId, shiftId, {
          ...(input.isAssigned != null ? { isAssigned: input.isAssigned } : {}),
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
        });
        if (assigning) await repository.clearOverlappingWaitlists(tx, volunteerId, updated.shift);
        return formatScheduleRecord(updated);
      });
    },

    async delete(volunteerId: number, shiftId: number) {
      const existing = await repository.findSchedule(prisma, volunteerId, shiftId);
      if (!existing) throw notFound('Schedule not found');
      assertEventCanModifySchedule(existing.shift.event.status);

      await prisma.schedule.delete({
        where: { volunteerId_shiftId: { volunteerId, shiftId } },
      });

      return true;
    },
  };
}
