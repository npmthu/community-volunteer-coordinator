import { ScheduleStatus, type Prisma, type PrismaClient } from '@prisma/client';
import { GraphQLError } from 'graphql';
import { formatScheduleRecord } from './schedules.mapper.js';
import { ACTIVE_SCHEDULE_STATUSES } from './schedules.constants.js';

export interface ScheduleFilter {
  shiftId?: number | null;
  volunteerId?: number | null;
  eventId?: number | null;
  status?: ScheduleStatus | null;
}

export interface CreateScheduleDto {
  volunteerId: number;
  shiftId: number;
  status?: ScheduleStatus | null;
  notes?: string | null;
}

export interface UpdateScheduleDto {
  status?: ScheduleStatus | null;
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
      event: { select: { id: true, title: true, status: true, applicationMode: true } },
    },
  },
  attendance: { select: { status: true } },
} satisfies Prisma.ScheduleInclude;

export function createSchedulesService(prisma: PrismaClient) {
  return {
    async list(filter?: ScheduleFilter) {
      const records = await prisma.schedule.findMany({
        where: {
          ...(filter?.shiftId != null ? { shiftId: filter.shiftId } : {}),
          ...(filter?.volunteerId != null ? { volunteerId: filter.volunteerId } : {}),
          ...(filter?.eventId != null ? { shift: { eventId: filter.eventId } } : {}),
          ...(filter?.status != null ? { status: filter.status } : {}),
        },
        include: scheduleReadInclude,
        orderBy: [{ shiftId: 'asc' }, { createdAt: 'desc' }],
      });

      return records.map((record) => formatScheduleRecord(record));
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
              select: { schedules: { where: { status: ScheduleStatus.CONFIRMED } } },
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
          extensions: { code: 'NOT_FOUND', reason: 'VOLUNTEER_NOT_FOUND' },
        });
      }

      if (volunteer.role !== 'VOLUNTEER') {
        throw new GraphQLError('Only users with VOLUNTEER role can be scheduled', {
          extensions: { code: 'BAD_USER_INPUT', reason: 'ROLE_NOT_VOLUNTEER' },
        });
      }

      if (!shift) {
        throw new GraphQLError('Shift not found', {
          extensions: { code: 'NOT_FOUND', reason: 'SHIFT_NOT_FOUND' },
        });
      }

      if (existing) {
        throw new GraphQLError('Volunteer is already scheduled for this shift', {
          extensions: { code: 'CONFLICT', reason: 'ALREADY_SCHEDULED' },
        });
      }

      const status = input.status ?? ScheduleStatus.CONFIRMED;
      if (status === ScheduleStatus.CONFIRMED && shift._count.schedules >= shift.quota) {
        throw new GraphQLError('Shift has reached maximum volunteer quota', {
          extensions: { code: 'BAD_USER_INPUT', reason: 'SHIFT_FULL' },
        });
      }

      const created = await prisma.schedule.create({
        data: {
          volunteerId: input.volunteerId,
          shiftId: input.shiftId,
          status,
          appliedAt: new Date(),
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
              _count: {
                select: { schedules: { where: { status: ScheduleStatus.CONFIRMED } } },
              },
            },
          },
        },
      });

      if (!existing) {
        throw new GraphQLError('Schedule not found', {
          extensions: { code: 'NOT_FOUND', reason: 'SCHEDULE_NOT_FOUND' },
        });
      }

      if (
        input.status === ScheduleStatus.CONFIRMED &&
        existing.status !== ScheduleStatus.CONFIRMED &&
        existing.shift._count.schedules >= existing.shift.quota
      ) {
        throw new GraphQLError('Shift has reached maximum volunteer quota', {
          extensions: { code: 'BAD_USER_INPUT', reason: 'SHIFT_FULL' },
        });
      }

      const shouldTouchAppliedAt =
        input.status != null &&
        ACTIVE_SCHEDULE_STATUSES.includes(
          input.status as (typeof ACTIVE_SCHEDULE_STATUSES)[number],
        );

      const updated = await prisma.schedule.update({
        where: { volunteerId_shiftId: { volunteerId, shiftId } },
        data: {
          ...(input.status != null ? { status: input.status } : {}),
          ...(shouldTouchAppliedAt ? { appliedAt: new Date() } : {}),
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
        },
        include: scheduleReadInclude,
      });

      return formatScheduleRecord(updated);
    },

    async delete(volunteerId: number, shiftId: number) {
      const existing = await prisma.schedule.findUnique({
        where: { volunteerId_shiftId: { volunteerId, shiftId } },
      });

      if (!existing) {
        throw new GraphQLError('Schedule not found', {
          extensions: { code: 'NOT_FOUND', reason: 'SCHEDULE_NOT_FOUND' },
        });
      }

      await prisma.schedule.delete({
        where: { volunteerId_shiftId: { volunteerId, shiftId } },
      });

      return true;
    },
  };
}
