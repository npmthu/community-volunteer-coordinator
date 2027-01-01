import { GraphQLError } from 'graphql';
import type { Prisma, PrismaClient } from '@prisma/client';
import { formatScheduleRecord } from './schedules.mapper.js';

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

const scheduleReadInclude = {
  volunteer: {
    select: { id: true, email: true, fullName: true, role: true, isEmailVerified: true },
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
      event: { select: { id: true, title: true, status: true } },
    },
  },
  attendance: { select: { status: true } },
} satisfies Prisma.ScheduleInclude;

function assertEventCanModifySchedule(eventStatus: string) {
  if (eventStatus === 'COMPLETED' || eventStatus === 'CANCELLED') {
    throw new GraphQLError(`Cannot modify schedules for a ${eventStatus.toLowerCase()} event`, {
      extensions: { code: 'BAD_USER_INPUT' },
    });
  }
  if (eventStatus === 'DRAFT') {
    throw new GraphQLError('Cannot schedule volunteers for a draft event', {
      extensions: { code: 'BAD_USER_INPUT' },
    });
  }
}

export function createSchedulesService(prisma: PrismaClient) {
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
      const [volunteer, shift, existing] = await Promise.all([
        prisma.user.findUnique({ where: { id: input.volunteerId } }),
        prisma.shift.findUnique({
          where: { id: input.shiftId },
          include: {
            event: { select: { status: true } },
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

      assertEventCanModifySchedule(shift.event.status);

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
      const existing = await prisma.schedule.findUnique({
        where: { volunteerId_shiftId: { volunteerId, shiftId } },
        include: {
          shift: {
            include: {
              event: { select: { status: true } },
              _count: {
                select: { schedules: { where: { isAssigned: true } } },
              },
            },
          },
        },
      });

      if (!existing) {
        throw new GraphQLError('Schedule not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      assertEventCanModifySchedule(existing.shift.event.status);

      if (
        input.isAssigned === true &&
        !existing.isAssigned &&
        existing.shift._count.schedules >= existing.shift.quota
      ) {
        throw new GraphQLError('Shift has reached maximum volunteer quota', {
          extensions: { code: 'BAD_USER_INPUT' },
        });
      }

      const updated = await prisma.schedule.update({
        where: { volunteerId_shiftId: { volunteerId, shiftId } },
        data: {
          ...(input.isAssigned !== undefined && input.isAssigned !== null
            ? { isAssigned: input.isAssigned }
            : {}),
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
        },
        include: scheduleReadInclude,
      });

      return formatScheduleRecord(updated);
    },

    async delete(volunteerId: number, shiftId: number) {
      const existing = await prisma.schedule.findUnique({
        where: { volunteerId_shiftId: { volunteerId, shiftId } },
        include: {
          shift: {
            include: {
              event: { select: { status: true } },
            },
          },
        },
      });

      if (!existing) {
        throw new GraphQLError('Schedule not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      assertEventCanModifySchedule(existing.shift.event.status);

      await prisma.schedule.delete({
        where: { volunteerId_shiftId: { volunteerId, shiftId } },
      });

      return true;
    },
  };
}
