import { GraphQLError } from 'graphql';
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
        orderBy: [{ shiftId: 'asc' }, { createdAt: 'desc' }],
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
      const [volunteer, shift, existing] = await Promise.all([
        prisma.user.findUnique({ where: { id: input.volunteerId } }),
        prisma.shift.findUnique({
          where: { id: input.shiftId },
          include: {
            _count: {
              select: { schedules: { where: { isAssigned: true } } },
            },
          },
        }),
        prisma.schedule.findUnique({
          where: {
            volunteerId_shiftId: {
              volunteerId: input.volunteerId,
              shiftId: input.shiftId,
            },
          },
        }),
      ]);

      if (!volunteer) {
        throw new GraphQLError('Volunteer not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      if (volunteer.role !== 'VOLUNTEER') {
        throw new GraphQLError('Only users with VOLUNTEER role can be scheduled', {
          extensions: { code: 'BAD_USER_INPUT' },
        });
      }

      if (!shift) {
        throw new GraphQLError('Shift not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      if (existing) {
        throw new GraphQLError('Volunteer is already scheduled for this shift', {
          extensions: { code: 'CONFLICT' },
        });
      }

      const willAssign = input.isAssigned ?? true;
      if (willAssign && shift._count.schedules >= shift.quota) {
        throw new GraphQLError('Shift has reached maximum volunteer quota', {
          extensions: { code: 'BAD_USER_INPUT' },
        });
      }

      const created = await prisma.schedule.create({
        data: {
          volunteerId: input.volunteerId,
          shiftId: input.shiftId,
          isAssigned: willAssign,
          notes: input.notes ?? null,
        },
        include: scheduleReadInclude,
      });

      return formatScheduleRecord(created);
    },

    async update(volunteerId: number, shiftId: number, input: UpdateScheduleDto) {
      return withScheduleLocks(volunteerId, shiftId, async (tx) => {
        const existing = await repository.findSchedule(tx, volunteerId, shiftId);
        if (!existing) throw notFound('Schedule not found');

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
      const existing = await prisma.schedule.findUnique({
        where: { volunteerId_shiftId: { volunteerId, shiftId } },
      });

      if (!existing) {
        throw new GraphQLError('Schedule not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      await prisma.schedule.delete({
        where: { volunteerId_shiftId: { volunteerId, shiftId } },
      });

      return true;
    },
  };
}
