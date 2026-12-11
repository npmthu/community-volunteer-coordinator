import type { Resolvers, Shift, UpdateShiftInput } from '../../generated/resolver-types.js';
import { ShiftStatus as GraphQLShiftStatus } from '../../generated/resolver-types.js';
import type { ShiftStatus as PrismaShiftStatus } from '@prisma/client';
import { createShiftsService } from '../../modules/shifts/shifts.service.js';
import { fromDbDate, fromDbTime } from '../../modules/shifts/shifts.time.js';

type DbShift = {
  id: string;
  eventId: string;
  name: string;
  shiftDate: Date;
  startTime: Date;
  endTime: Date;
  quota: number;
  description: string | null;
  expRequired: boolean;
  status: PrismaShiftStatus;
};

function mapStatus(status: PrismaShiftStatus): GraphQLShiftStatus {
  if (status === 'CLOSED') return GraphQLShiftStatus.Closed;
  if (status === 'CANCELLED') return GraphQLShiftStatus.Cancelled;
  return GraphQLShiftStatus.Open;
}

function mapShift(shift: DbShift): Shift {
  return {
    id: shift.id,
    eventId: shift.eventId,
    name: shift.name,
    shiftDate: fromDbDate(shift.shiftDate),
    startTime: fromDbTime(shift.startTime),
    endTime: fromDbTime(shift.endTime),
    quota: shift.quota,
    description: shift.description,
    expRequired: shift.expRequired,
    status: mapStatus(shift.status),
    requiredSkills: [],
    signedUpCount: 0,
    slotsLeft: Math.max(shift.quota, 0),
  };
}

function mapStatusInput(
  status: UpdateShiftInput['status'],
): 'OPEN' | 'CLOSED' | 'CANCELLED' | undefined {
  if (status === 'OPEN') return 'OPEN';
  if (status === 'CLOSED') return 'CLOSED';
  if (status === 'CANCELLED') return 'CANCELLED';
  return undefined;
}

export const shiftResolvers: Resolvers = {
  Query: {
    shift: (_parent, args, context) =>
      createShiftsService(context.prisma)
        .getShift(args.id, context)
        .then((shift) => (shift ? mapShift(shift) : null)),
    shifts: (_parent, args, context) =>
      createShiftsService(context.prisma)
        .listShifts(args.eventId, context)
        .then((shifts) => shifts.map(mapShift)),
  },
  Mutation: {
    createShift: (_parent, args, context) =>
      createShiftsService(context.prisma)
        .createShift(
          {
            eventId: args.input.eventId,
            name: args.input.name,
            shiftDate: args.input.shiftDate,
            startTime: args.input.startTime,
            endTime: args.input.endTime,
            quota: args.input.quota,
            description: args.input.description,
            expRequired: args.input.expRequired ?? false,
            skillIds: args.input.skillIds ?? [],
          },
          context,
        )
        .then(mapShift),
    updateShift: (_parent, args, context) => {
      const input: Parameters<ReturnType<typeof createShiftsService>['updateShift']>[1] = {};
      if (args.input.name !== undefined && args.input.name !== null) input.name = args.input.name;
      if (args.input.shiftDate !== undefined && args.input.shiftDate !== null)
        input.shiftDate = args.input.shiftDate;
      if (args.input.startTime !== undefined && args.input.startTime !== null)
        input.startTime = args.input.startTime;
      if (args.input.endTime !== undefined && args.input.endTime !== null)
        input.endTime = args.input.endTime;
      if (args.input.quota !== undefined && args.input.quota !== null)
        input.quota = args.input.quota;
      if (args.input.description !== undefined) input.description = args.input.description;
      if (args.input.expRequired !== undefined && args.input.expRequired !== null)
        input.expRequired = args.input.expRequired;
      const status = mapStatusInput(args.input.status);
      if (status !== undefined) input.status = status;
      if (args.input.skillIds !== undefined) input.skillIds = args.input.skillIds ?? undefined;
      return createShiftsService(context.prisma)
        .updateShift(args.id, input, context)
        .then(mapShift);
    },
    deleteShift: (_parent, args, context) =>
      createShiftsService(context.prisma).deleteShift(args.id, context),
  },
  Shift: {
    signedUpCount: (parent, _args, context) => context.signedUpCountLoader.load(parent.id),
    slotsLeft: async (parent, _args, context) => {
      const signedUpCount = await context.signedUpCountLoader.load(parent.id);
      return Math.max(parent.quota - signedUpCount, 0);
    },
    requiredSkills: (parent, _args, context) => context.requiredSkillsLoader.load(parent.id),
  },
};
