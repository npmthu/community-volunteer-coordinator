import { ApplicationMode, ScheduleStatus, type PrismaClient } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { toDbDate, toDbTime } from '../shifts/shifts.time.js';
import { createSchedulesRepository } from './schedules.repository.js';
import { createApplyService } from './apply.service.js';

type Repository = ReturnType<typeof createSchedulesRepository>;

const event = {
  id: 1,
  title: 'Community Clean-up',
  status: 'UPCOMING' as const,
  applicationMode: ApplicationMode.INSTANT,
};
const shift = {
  id: 7,
  eventId: 1,
  shiftName: 'Morning',
  shiftDate: toDbDate('2026-12-12'),
  startTime: toDbTime('09:00'),
  endTime: toDbTime('11:00'),
  quota: 2,
  expRequired: false,
  event,
};

function schedule(status: ScheduleStatus = ScheduleStatus.CONFIRMED) {
  return {
    volunteerId: 9,
    shiftId: 7,
    status,
    appliedAt: new Date('2026-12-01T00:00:00Z'),
    notes: null,
    createdAt: new Date('2026-12-01T00:00:00Z'),
    updatedAt: new Date('2026-12-01T00:00:00Z'),
    shift,
    attendance: null,
  };
}

function setup(overrides: Partial<Repository> = {}, currentTime = '2026-12-12T00:00:00.000Z') {
  const defaults: Repository = {
    findUserStatus: vi.fn().mockResolvedValue({ status: 'ACTIVE' }),
    findUserStatusInTransaction: vi.fn().mockResolvedValue({ status: 'ACTIVE' }),
    findShift: vi.fn().mockResolvedValue(shift),
    findShiftInTransaction: vi.fn().mockResolvedValue(shift),
    lockUser: vi.fn().mockResolvedValue(undefined),
    lockShift: vi.fn().mockResolvedValue(undefined),
    findSchedule: vi.fn().mockResolvedValue(null),
    countActive: vi.fn().mockResolvedValue(0),
    countActiveForVolunteerInEvent: vi.fn().mockResolvedValue(0),
    findActiveForVolunteerOnDate: vi.fn().mockResolvedValue([]),
    loadEligibility: vi.fn().mockResolvedValue({
      requiredSkillIds: [],
      skillIds: [],
      attendedCount: 1,
    }),
    activateOrCreate: vi.fn().mockResolvedValue(schedule()),
    deactivate: vi.fn().mockResolvedValue(schedule(ScheduleStatus.CANCELLED)),
    hasAttendanceInTransaction: vi.fn().mockResolvedValue(false),
    listByVolunteer: vi.fn().mockResolvedValue([]),
  } as unknown as Repository;
  const repository = { ...defaults, ...overrides } as Repository;
  const prisma = {
    $transaction: vi.fn((callback: (tx: object) => unknown) => callback({})),
  } as unknown as PrismaClient;
  const service = createApplyService(prisma, repository, {
    now: () => new Date(currentTime),
    cancelDeadlineHours: 24,
  });
  return { service, repository };
}

const volunteer = { currentUser: { userId: 9, role: 'VOLUNTEER' as const } };
const coordinator = { currentUser: { userId: 2, role: 'COORDINATOR' as const } };

describe('apply service', () => {
  it('requires a signed-in volunteer with active database status', async () => {
    const { service, repository } = setup({
      findUserStatus: vi.fn().mockResolvedValue({ status: 'INACTIVE' }),
    });
    await expect(service.signUpForShift(7, { currentUser: null })).rejects.toMatchObject({
      extensions: { code: 'UNAUTHENTICATED' },
    });
    await expect(service.signUpForShift(7, coordinator)).rejects.toMatchObject({
      extensions: { code: 'FORBIDDEN' },
    });
    await expect(service.signUpForShift(7, volunteer)).rejects.toMatchObject({
      extensions: { code: 'FORBIDDEN' },
    });
    expect(repository.findShift).not.toHaveBeenCalled();
  });

  it('hides draft, cancelled, completed, and missing shifts', async () => {
    for (const status of ['DRAFT', 'CANCELLED', 'COMPLETED'] as const) {
      const { service } = setup({
        findShift: vi.fn().mockResolvedValue({ ...shift, event: { ...event, status } }),
      });
      await expect(service.signUpForShift(7, volunteer)).rejects.toMatchObject({
        extensions: { code: 'NOT_FOUND' },
      });
    }
    const { service } = setup({ findShift: vi.fn().mockResolvedValue(null) });
    await expect(service.signUpForShift(7, volunteer)).rejects.toMatchObject({
      extensions: { code: 'NOT_FOUND' },
    });
  });

  it('rejects a started shift with the reason code', async () => {
    const { service } = setup({}, '2026-12-12T02:00:00.000Z');
    await expect(service.signUpForShift(7, volunteer)).rejects.toMatchObject({
      extensions: { code: 'CONFLICT', reason: 'SHIFT_STARTED' },
    });
  });

  it('rejects volunteers who do not meet hard eligibility rules', async () => {
    const missingSkill = setup({
      loadEligibility: vi.fn().mockResolvedValue({
        requiredSkillIds: [3],
        skillIds: [],
        attendedCount: 1,
      }),
    });
    await expect(missingSkill.service.signUpForShift(7, volunteer)).rejects.toMatchObject({
      extensions: { code: 'CONFLICT', reason: 'INELIGIBLE' },
    });
    expect(missingSkill.repository.activateOrCreate).not.toHaveBeenCalled();

    const noExperience = setup({
      findShift: vi.fn().mockResolvedValue({ ...shift, expRequired: true }),
      findShiftInTransaction: vi.fn().mockResolvedValue({ ...shift, expRequired: true }),
      loadEligibility: vi.fn().mockResolvedValue({
        requiredSkillIds: [],
        skillIds: [],
        attendedCount: 0,
      }),
    });
    await expect(noExperience.service.signUpForShift(7, volunteer)).rejects.toMatchObject({
      extensions: { code: 'CONFLICT', reason: 'INELIGIBLE' },
    });
  });

  it('locks user before shift and returns an active signup unchanged', async () => {
    const active = schedule();
    const { service, repository } = setup({ findSchedule: vi.fn().mockResolvedValue(active) });
    await expect(service.signUpForShift(7, volunteer)).resolves.toMatchObject({
      status: ScheduleStatus.CONFIRMED,
    });
    expect(vi.mocked(repository.lockUser).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(repository.lockShift).mock.invocationCallOrder[0]!,
    );
    expect(repository.countActive).not.toHaveBeenCalled();
    expect(repository.activateOrCreate).not.toHaveBeenCalled();
  });

  it('returns SHIFT_FULL when no quota remains', async () => {
    const fullShift = { ...shift, quota: 1 };
    const { service } = setup({
      findShift: vi.fn().mockResolvedValue(fullShift),
      findShiftInTransaction: vi.fn().mockResolvedValue(fullShift),
      countActive: vi.fn().mockResolvedValue(1),
    });
    await expect(service.signUpForShift(7, volunteer)).rejects.toMatchObject({
      extensions: { code: 'CONFLICT', reason: 'SHIFT_FULL' },
    });
  });

  it('returns TIME_OVERLAP for a competing active shift', async () => {
    const overlapping = {
      ...shift,
      id: 8,
      startTime: toDbTime('10:00'),
      endTime: toDbTime('12:00'),
    };
    const { service } = setup({
      findActiveForVolunteerOnDate: vi.fn().mockResolvedValue([{ shift: overlapping }]),
    });
    await expect(service.signUpForShift(7, volunteer)).rejects.toMatchObject({
      extensions: { code: 'CONFLICT', reason: 'TIME_OVERLAP' },
    });
  });

  it('reactivates a cancelled row after eligibility checks', async () => {
    const { service, repository } = setup({
      findSchedule: vi.fn().mockResolvedValue(schedule(ScheduleStatus.CANCELLED)),
    });
    await expect(service.signUpForShift(7, volunteer)).resolves.toMatchObject({
      status: ScheduleStatus.CONFIRMED,
    });
    expect(repository.activateOrCreate).toHaveBeenCalledOnce();
  });

  it('does not reactivate a cancelled signup after the shift fills', async () => {
    const fullShift = { ...shift, quota: 1 };
    const { service, repository } = setup({
      findSchedule: vi.fn().mockResolvedValue(schedule(ScheduleStatus.CANCELLED)),
      findShift: vi.fn().mockResolvedValue(fullShift),
      findShiftInTransaction: vi.fn().mockResolvedValue(fullShift),
      countActive: vi.fn().mockResolvedValue(1),
    });
    await expect(service.signUpForShift(7, volunteer)).rejects.toMatchObject({
      extensions: { code: 'CONFLICT', reason: 'SHIFT_FULL' },
    });
    expect(repository.activateOrCreate).not.toHaveBeenCalled();
  });

  it('creates a REVIEW application as PENDING without quota or overlap checks', async () => {
    const reviewEvent = { ...event, applicationMode: ApplicationMode.REVIEW };
    const reviewShift = { ...shift, quota: 1, event: reviewEvent };
    const overlapping = {
      ...shift,
      id: 8,
      startTime: toDbTime('10:00'),
      endTime: toDbTime('12:00'),
    };
    const { service, repository } = setup({
      findShift: vi.fn().mockResolvedValue(reviewShift),
      findShiftInTransaction: vi.fn().mockResolvedValue(reviewShift),
      countActive: vi.fn().mockResolvedValue(reviewShift.quota),
      findActiveForVolunteerOnDate: vi.fn().mockResolvedValue([{ shift: overlapping }]),
      activateOrCreate: vi.fn().mockResolvedValue(schedule(ScheduleStatus.PENDING)),
    });

    await expect(service.signUpForShift(7, volunteer)).resolves.toMatchObject({
      status: ScheduleStatus.PENDING,
    });
    expect(repository.activateOrCreate).toHaveBeenCalledWith(
      expect.anything(),
      9,
      7,
      ScheduleStatus.PENDING,
    );
    expect(repository.countActive).not.toHaveBeenCalled();
    expect(repository.findActiveForVolunteerOnDate).not.toHaveBeenCalled();
  });

  it('accepts REVIEW applications with eligibility warnings', async () => {
    const reviewEvent = { ...event, applicationMode: ApplicationMode.REVIEW };
    const reviewShift = { ...shift, event: reviewEvent };
    const { service, repository } = setup({
      findShift: vi.fn().mockResolvedValue(reviewShift),
      findShiftInTransaction: vi.fn().mockResolvedValue(reviewShift),
      loadEligibility: vi
        .fn()
        .mockResolvedValue({ requiredSkillIds: [3], skillIds: [], attendedCount: 0 }),
      activateOrCreate: vi.fn().mockResolvedValue(schedule(ScheduleStatus.PENDING)),
    });

    await expect(service.signUpForShift(7, volunteer)).resolves.toMatchObject({
      status: 'PENDING',
      eligibilityWarnings: ['This shift requires skill 3; the coordinator decides.'],
    });
    expect(repository.activateOrCreate).toHaveBeenCalledOnce();
  });

  it('caps REVIEW applications at five active schedules per event', async () => {
    const reviewEvent = { ...event, applicationMode: ApplicationMode.REVIEW };
    const reviewShift = { ...shift, event: reviewEvent };
    const { service, repository } = setup({
      findShift: vi.fn().mockResolvedValue(reviewShift),
      findShiftInTransaction: vi.fn().mockResolvedValue(reviewShift),
      countActiveForVolunteerInEvent: vi.fn().mockResolvedValue(5),
    });

    await expect(service.signUpForShift(7, volunteer)).rejects.toMatchObject({
      extensions: { code: 'CONFLICT', reason: 'MAX_ACTIVE_SCHEDULES' },
    });
    expect(repository.activateOrCreate).not.toHaveBeenCalled();
  });

  it('cancels before the deadline and returns cancelled state', async () => {
    const { service, repository } = setup(
      { findSchedule: vi.fn().mockResolvedValue(schedule()) },
      '2026-12-11T00:00:00.000Z',
    );
    await expect(service.cancelSignup(7, 'Plans changed', volunteer)).resolves.toMatchObject({
      status: ScheduleStatus.CANCELLED,
    });
    expect(repository.deactivate).toHaveBeenCalledWith(expect.anything(), 9, 7, 'Plans changed');
  });

  it('rejects cancellation inside the deadline or after attendance', async () => {
    const tooLate = setup(
      { findSchedule: vi.fn().mockResolvedValue(schedule()) },
      '2026-12-11T08:00:00.000Z',
    );
    await expect(tooLate.service.cancelSignup(7, null, volunteer)).rejects.toMatchObject({
      extensions: { code: 'CONFLICT', reason: 'TOO_LATE_TO_CANCEL' },
    });

    const alreadyStarted = setup(
      { findSchedule: vi.fn().mockResolvedValue(schedule()) },
      '2026-12-12T02:00:00.000Z',
    );
    await expect(alreadyStarted.service.cancelSignup(7, null, volunteer)).rejects.toMatchObject({
      extensions: { code: 'CONFLICT', reason: 'TOO_LATE_TO_CANCEL' },
    });

    const attended = setup(
      {
        findSchedule: vi.fn().mockResolvedValue(schedule()),
        hasAttendanceInTransaction: vi.fn().mockResolvedValue(true),
      },
      '2026-12-11T00:00:00.000Z',
    );
    await expect(attended.service.cancelSignup(7, null, volunteer)).rejects.toMatchObject({
      extensions: { code: 'CONFLICT', reason: 'HAS_ATTENDANCE' },
    });
  });

  it('returns an already-cancelled signup unchanged', async () => {
    const cancelled = schedule(ScheduleStatus.CANCELLED);
    const { service, repository } = setup(
      { findSchedule: vi.fn().mockResolvedValue(cancelled) },
      '2026-12-12T04:00:00.000Z',
    );
    await expect(service.cancelSignup(7, null, volunteer)).resolves.toMatchObject({
      status: ScheduleStatus.CANCELLED,
    });
    expect(repository.deactivate).not.toHaveBeenCalled();
  });

  it('validates shiftId and normalizes cancellation notes at the boundary', async () => {
    const { service, repository } = setup(
      { findSchedule: vi.fn().mockResolvedValue(schedule()) },
      '2026-12-11T00:00:00.000Z',
    );
    await expect(service.signUpForShift(0, volunteer)).rejects.toMatchObject({
      extensions: { code: 'BAD_USER_INPUT' },
    });
    await expect(service.cancelSignup(-1, null, volunteer)).rejects.toMatchObject({
      extensions: { code: 'BAD_USER_INPUT' },
    });
    await expect(service.cancelSignup(7, 'a'.repeat(501), volunteer)).rejects.toMatchObject({
      extensions: { code: 'BAD_USER_INPUT' },
    });
    await service.cancelSignup(7, '   ', volunteer);
    expect(repository.deactivate).toHaveBeenCalledWith(expect.anything(), 9, 7, null);
  });

  it('returns NOT_FOUND when cancelling a missing signup and allows cancelDeadlineHours = 0', async () => {
    const missing = setup({ findSchedule: vi.fn().mockResolvedValue(null) });
    await expect(missing.service.cancelSignup(7, null, volunteer)).rejects.toMatchObject({
      extensions: { code: 'NOT_FOUND' },
    });

    const prisma = {
      $transaction: vi.fn((callback: (tx: object) => unknown) => callback({})),
    } as unknown as PrismaClient;
    const deactivate = vi.fn().mockResolvedValue(schedule(ScheduleStatus.CANCELLED));
    const repository = {
      findUserStatus: vi.fn().mockResolvedValue({ status: 'ACTIVE' }),
      findUserStatusInTransaction: vi.fn().mockResolvedValue({ status: 'ACTIVE' }),
      lockUser: vi.fn().mockResolvedValue(undefined),
      lockShift: vi.fn().mockResolvedValue(undefined),
      findSchedule: vi.fn().mockResolvedValue(schedule()),
      hasAttendanceInTransaction: vi.fn().mockResolvedValue(false),
      deactivate,
    } as unknown as Repository;
    const zeroDeadlineService = createApplyService(prisma, repository, {
      now: () => new Date('2026-12-12T01:59:00.000Z'),
      cancelDeadlineHours: 0,
    });
    await expect(zeroDeadlineService.cancelSignup(7, null, volunteer)).resolves.toMatchObject({
      status: ScheduleStatus.CANCELLED,
    });
    expect(deactivate).toHaveBeenCalledOnce();
  });

  it('rechecks user status and shift eligibility inside the transaction', async () => {
    const deactivatedUser = setup({
      findUserStatusInTransaction: vi.fn().mockResolvedValue({ status: 'INACTIVE' }),
    });
    await expect(deactivatedUser.service.signUpForShift(7, volunteer)).rejects.toMatchObject({
      extensions: { code: 'FORBIDDEN' },
    });

    const cancelledShift = setup({
      findShiftInTransaction: vi
        .fn()
        .mockResolvedValue({ ...shift, event: { ...event, status: 'CANCELLED' } }),
    });
    await expect(cancelledShift.service.signUpForShift(7, volunteer)).rejects.toMatchObject({
      extensions: { code: 'NOT_FOUND' },
    });
  });

  it('filters and sorts myShifts by UPCOMING, PAST, and ALL', async () => {
    const pastShift = {
      ...shift,
      id: 5,
      shiftDate: toDbDate('2026-12-11'),
      startTime: toDbTime('08:00'),
      endTime: toDbTime('10:00'),
    };
    const laterShift = {
      ...shift,
      id: 8,
      shiftDate: toDbDate('2026-12-13'),
      startTime: toDbTime('14:00'),
      endTime: toDbTime('16:00'),
    };
    const { service } = setup(
      {
        listByVolunteer: vi.fn().mockResolvedValue([
          { ...schedule(), shiftId: 8, shift: laterShift },
          { ...schedule(), shiftId: 5, shift: pastShift },
          { ...schedule(), shiftId: 7, shift },
        ]),
      },
      '2026-12-12T00:00:00.000Z',
    );

    const upcoming = await service.myShifts('UPCOMING', volunteer);
    expect(upcoming.map((item) => item.shiftId)).toEqual([7, 8]);

    const past = await service.myShifts('PAST', volunteer);
    expect(past.map((item) => item.shiftId)).toEqual([5]);

    const all = await service.myShifts('ALL', volunteer);
    expect(all.map((item) => item.shiftId)).toEqual([5, 7, 8]);
  });
});
