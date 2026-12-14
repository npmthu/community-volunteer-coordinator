import { describe, expect, it, vi, beforeEach } from 'vitest';
import { GraphQLError } from 'graphql';
import { schedulesResolver } from './schedules.resolver.js';
import { createSchedulesService } from '../../modules/schedules/schedules.service.js';
import { createApplyService } from '../../modules/schedules/apply.service.js';

vi.mock('../../modules/schedules/schedules.service.js', () => ({
  createSchedulesService: vi.fn(),
}));

vi.mock('../../modules/schedules/apply.service.js', () => ({
  createApplyService: vi.fn(),
}));

type ResolverFn = (parent: unknown, args: unknown, context: unknown) => unknown;

function invoke(resolver: unknown, args: unknown, context: unknown) {
  return (resolver as ResolverFn)({}, args, context);
}

describe('schedulesResolver', () => {
  const mockSchedulesService = {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };

  const mockApplyService = {
    myShifts: vi.fn(),
    signUpForShift: vi.fn(),
    cancelSignup: vi.fn(),
  };

  const baseContext = {
    prisma: {} as never,
    currentUser: { userId: 1, role: 'COORDINATOR' },
  } as never;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createSchedulesService).mockReturnValue(mockSchedulesService as never);
    vi.mocked(createApplyService).mockReturnValue(mockApplyService as never);
  });

  describe('Query', () => {
    it('throws UNAUTHENTICATED when schedules is called without currentUser', () => {
      const unauthContext = { prisma: {} as never, currentUser: null } as never;

      expect(() => invoke(schedulesResolver.Query?.schedules, {}, unauthContext)).toThrow(
        GraphQLError,
      );
    });

    it('delegates schedules query to schedulesService.list', async () => {
      mockSchedulesService.list.mockResolvedValue([]);

      await invoke(
        schedulesResolver.Query?.schedules,
        { shiftId: 10, volunteerId: 2, isAssigned: true },
        baseContext,
      );

      expect(mockSchedulesService.list).toHaveBeenCalledWith({
        shiftId: 10,
        volunteerId: 2,
        isAssigned: true,
      });
    });

    it('delegates mySchedules query using currentUser.userId', async () => {
      mockSchedulesService.list.mockResolvedValue([]);

      await invoke(schedulesResolver.Query?.mySchedules, {}, baseContext);

      expect(mockSchedulesService.list).toHaveBeenCalledWith({ volunteerId: 1 });
    });
  });

  describe('Mutation', () => {
    it('throws FORBIDDEN when non-coordinator calls createSchedule', () => {
      const volunteerContext = {
        prisma: {} as never,
        currentUser: { userId: 2, role: 'VOLUNTEER' },
      } as never;

      expect(() =>
        invoke(
          schedulesResolver.Mutation?.createSchedule,
          { input: { volunteerId: 2, shiftId: 5 } },
          volunteerContext,
        ),
      ).toThrow(GraphQLError);
    });

    it('allows coordinator to create, update, and delete schedules', async () => {
      mockSchedulesService.create.mockResolvedValue({ volunteerId: 2, shiftId: 5 });
      mockSchedulesService.update.mockResolvedValue({
        volunteerId: 2,
        shiftId: 5,
        isAssigned: true,
      });
      mockSchedulesService.delete.mockResolvedValue(true);

      await invoke(
        schedulesResolver.Mutation?.createSchedule,
        { input: { volunteerId: 2, shiftId: 5 } },
        baseContext,
      );
      expect(mockSchedulesService.create).toHaveBeenCalledWith({ volunteerId: 2, shiftId: 5 });

      await invoke(
        schedulesResolver.Mutation?.updateSchedule,
        { volunteerId: 2, shiftId: 5, input: { isAssigned: true } },
        baseContext,
      );
      expect(mockSchedulesService.update).toHaveBeenCalledWith(2, 5, { isAssigned: true });

      const deleted = await invoke(
        schedulesResolver.Mutation?.deleteSchedule,
        { volunteerId: 2, shiftId: 5 },
        baseContext,
      );
      expect(deleted).toBe(true);
    });
  });
});
