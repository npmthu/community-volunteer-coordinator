import { GraphQLError } from 'graphql';
import type { PrismaClient } from '@prisma/client';
import type { UserRole } from '../../generated/resolver-types.js';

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

function formatSchedule(record: {
  volunteerId: number;
  shiftId: number;
  isAssigned: boolean;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  volunteer?: {
    id: number;
    email: string;
    fullName: string;
    role: 'COORDINATOR' | 'VOLUNTEER';
  };
  shift?: {
    id: number;
    eventId: number;
    shiftName: string;
    shiftDate: Date;
    startTime: Date;
    endTime: Date;
    quota: number;
  };
}) {
  return {
    ...record,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    volunteer: record.volunteer
      ? {
          ...record.volunteer,
          role: record.volunteer.role as UserRole,
        }
      : undefined,
    shift: record.shift
      ? {
          ...record.shift,
          shiftDate: record.shift.shiftDate.toISOString().split('T')[0],
          startTime: record.shift.startTime.toISOString(),
          endTime: record.shift.endTime.toISOString(),
        }
      : undefined,
  };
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
        include: {
          volunteer: {
            select: { id: true, email: true, fullName: true, role: true },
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
            },
          },
        },
        orderBy: [{ shiftId: 'asc' }, { createdAt: 'desc' }],
      });

      return records.map(formatSchedule);
    },

    async getById(volunteerId: number, shiftId: number) {
      const record = await prisma.schedule.findUnique({
        where: {
          volunteerId_shiftId: { volunteerId, shiftId },
        },
        include: {
          volunteer: {
            select: { id: true, email: true, fullName: true, role: true },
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
            },
          },
        },
      });

      return record ? formatSchedule(record) : null;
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
        include: {
          volunteer: {
            select: { id: true, email: true, fullName: true, role: true },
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
            },
          },
        },
      });

      return formatSchedule(created);
    },

    async update(volunteerId: number, shiftId: number, input: UpdateScheduleDto) {
      const existing = await prisma.schedule.findUnique({
        where: { volunteerId_shiftId: { volunteerId, shiftId } },
        include: {
          shift: {
            include: {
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

      // Nếu chuyển từ false -> true thì check lại quota của ca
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
        include: {
          volunteer: {
            select: { id: true, email: true, fullName: true, role: true },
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
            },
          },
        },
      });

      return formatSchedule(updated);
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
