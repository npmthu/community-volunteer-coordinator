import type { Resolvers, Shift, ShiftConflict } from '../../generated/resolver-types.js';
import { createShiftsService } from '../../modules/shifts/shifts.service.js';
import { fromDbDate, fromDbTime } from '../../modules/shifts/shifts.time.js';

type DbShift = {
  id: number;
  eventId: number;
  shiftName: string;
  shiftDate: Date;
  startTime: Date;
  endTime: Date;
  quota: number;
  description: string | null;
  expRequired: boolean;
  signedUpCount?: number;
  slotsLeft?: number;
  viewerSignedUp?: boolean;
  hasTimeConflict?: boolean;
  canApply?: boolean;
  viewerWaitlisted?: boolean;
  canJoinWaitlist?: boolean;
  conflictingShifts?: ShiftConflict[];
};

function mapShift(shift: DbShift): Shift {
  return {
    id: shift.id,
    eventId: shift.eventId,
    shiftName: shift.shiftName,
    shiftDate: fromDbDate(shift.shiftDate),
    startTime: fromDbTime(shift.startTime),
    endTime: fromDbTime(shift.endTime),
    quota: shift.quota,
    description: shift.description,
    expRequired: shift.expRequired,
    requiredSkills: [],
    signedUpCount: shift.signedUpCount ?? 0,
    slotsLeft: shift.slotsLeft ?? Math.max(shift.quota, 0),
    viewerSignedUp: shift.viewerSignedUp ?? false,
    hasTimeConflict: shift.hasTimeConflict ?? false,
    canApply: shift.canApply ?? false,
    viewerWaitlisted: shift.viewerWaitlisted ?? false,
    canJoinWaitlist: shift.canJoinWaitlist ?? false,
    conflictingShifts: shift.conflictingShifts ?? [],
  };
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
    availableShifts: (_parent, args, context) =>
      createShiftsService(context.prisma)
        .listAvailableShiftsForVolunteer(args.filter ?? undefined, context)
        .then((shifts) => shifts.map(mapShift)),
  },
  Mutation: {
    createShift: (_parent, args, context) =>
      createShiftsService(context.prisma)
        .createShift(
          {
            eventId: args.input.eventId,
            shiftName: args.input.shiftName,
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
      if (args.input.shiftName !== undefined && args.input.shiftName !== null)
        input.shiftName = args.input.shiftName;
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
    viewerSignedUp: (parent, _args, context) => context.viewerSignedUpLoader.load(parent.id),
    requiredSkills: (parent, _args, context) => context.requiredSkillsLoader.load(parent.id),
  },
};
