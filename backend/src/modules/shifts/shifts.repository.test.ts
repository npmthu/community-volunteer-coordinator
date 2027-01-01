import type { PrismaClient } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';

import { QR_ERROR_MESSAGES } from '../attendance/qr/qr.constants.js';

import { createShiftsRepository, type UpdateShiftData } from './shifts.repository.js';

import type { QRProtectedShift } from './shifts.qr-protection.js';

import { shiftStartInstant, toDbDate, toDbTime } from './shifts.time.js';

const TEST_SHIFT_ID = 1;

const TEST_DATE = {
  ORIGINAL: '2026-12-20',
  UPDATED: '2026-12-21',
} as const;

const TEST_TIME = {
  START: '08:00',
  END: '11:00',
  UPDATED_START: '09:00',
  UPDATED_END: '12:00',
} as const;

const TEST_QUOTA = {
  ACTIVE_SIGNUPS: 3,
  VALID: 5,
  INVALID: 2,
} as const;

const TEST_TOKEN = 'repository-test-qr-token';
const TEST_SHIFT_NAME = 'Updated Morning Shift';

function createShiftWithoutQR(): QRProtectedShift {
  return {
    shiftDate: toDbDate(TEST_DATE.ORIGINAL),
    startTime: toDbTime(TEST_TIME.START),
    endTime: toDbTime(TEST_TIME.END),
    qrToken: null,
    qrExpiresAt: null,
  };
}

function createShiftWithQR(): QRProtectedShift {
  const shift = createShiftWithoutQR();

  return {
    ...shift,
    qrToken: TEST_TOKEN,
    qrExpiresAt: shiftStartInstant(shift),
  };
}

function setup(existing: QRProtectedShift | null = createShiftWithoutQR()) {
  const operations: string[] = [];

  const updatedShift = {
    id: TEST_SHIFT_ID,
    ...existing,
  };

  const tx = {
    $queryRaw: vi.fn(async () => {
      operations.push('lock');
      return [{ shift_id: TEST_SHIFT_ID }];
    }),

    skill: { count: vi.fn().mockResolvedValue(2) },
    shiftSkillRequired: { deleteMany: vi.fn(), createMany: vi.fn() },
    shift: {
      create: vi.fn().mockResolvedValue(updatedShift),
      findUnique: vi.fn(async () => {
        operations.push('read');
        return existing;
      }),

      update: vi.fn(async () => {
        operations.push('update');
        return updatedShift;
      }),
    },

    schedule: {
      count: vi.fn(async () => {
        operations.push('count');
        return TEST_QUOTA.ACTIVE_SIGNUPS;
      }),
    },
  };

  const transaction = vi.fn(async (operation: (client: typeof tx) => Promise<unknown>) => {
    return operation(tx);
  });

  const prisma = {
    $transaction: transaction,
  } as unknown as PrismaClient;

  const repository = createShiftsRepository(prisma);

  return {
    repository,
    transaction,
    tx,
    operations,
    updatedShift,
  };
}

describe('shift skill persistence', () => {
  const data = {
    ...createShiftWithoutQR(),
    eventId: 1,
    shiftName: 'Morning',
    quota: 4,
    description: null,
    expRequired: false,
  };

  it('creates the shift with validated skill links in its transaction', async () => {
    const { repository, tx, transaction } = setup();
    await repository.create({ ...data, skillIds: [2, 5] });
    expect(transaction).toHaveBeenCalledOnce();
    expect(tx.skill.count).toHaveBeenCalledWith({ where: { id: { in: [2, 5] } } });
    expect(tx.shift.create).toHaveBeenCalledWith({
      data: { ...data, shiftSkills: { create: [{ skillId: 2 }, { skillId: 5 }] } },
      include: { event: true },
    });
  });

  it('preserves omitted requirements and clears an explicit empty list', async () => {
    const { repository, tx } = setup();
    await repository.update(1, { description: 'Changed' });
    expect(tx.shiftSkillRequired.deleteMany).not.toHaveBeenCalled();
    await repository.update(1, { skillIds: [] });
    expect(tx.shiftSkillRequired.deleteMany).toHaveBeenCalledWith({ where: { shiftId: 1 } });
    expect(tx.shiftSkillRequired.createMany).not.toHaveBeenCalled();
  });

  it('replaces the skill links on the locked shift', async () => {
    const { repository, tx, transaction } = setup();
    await repository.update(1, { skillIds: [2, 5] });
    expect(transaction).toHaveBeenCalledOnce();
    expect(tx.shiftSkillRequired.deleteMany).toHaveBeenCalledWith({ where: { shiftId: 1 } });
    expect(tx.shiftSkillRequired.createMany).toHaveBeenCalledWith({
      data: [
        { shiftId: 1, skillId: 2 },
        { shiftId: 1, skillId: 5 },
      ],
    });
  });

  it('rejects unknown skills before changing a shift or its links', async () => {
    const { repository, tx } = setup();
    tx.skill.count.mockResolvedValue(1);
    const expected = { extensions: { code: 'BAD_USER_INPUT' } };
    await expect(repository.create({ ...data, skillIds: [1, 99] })).rejects.toMatchObject(expected);
    await expect(repository.update(1, { skillIds: [1, 99] })).rejects.toMatchObject(expected);
    expect(tx.shift.create).not.toHaveBeenCalled();
    expect(tx.shift.update).not.toHaveBeenCalled();
    expect(tx.shiftSkillRequired.deleteMany).not.toHaveBeenCalled();
  });
});

describe('Shift Repository QR Protection', () => {
  it('QR-REPO-P01: locks before reading and updating', async () => {
    const { repository, transaction, tx, operations } = setup();

    const data: UpdateShiftData = {
      quota: TEST_QUOTA.VALID,
    };

    await repository.update(TEST_SHIFT_ID, data);

    expect(transaction).toHaveBeenCalledTimes(1);

    expect(operations).toEqual(['lock', 'read', 'count', 'update']);

    expect(tx.$queryRaw).toHaveBeenCalledWith(
      expect.arrayContaining([expect.stringContaining('FOR UPDATE')]),
      TEST_SHIFT_ID,
    );

    expect(tx.shift.findUnique).toHaveBeenCalledWith({
      where: { id: TEST_SHIFT_ID },
      select: {
        shiftDate: true,
        startTime: true,
        endTime: true,
        qrToken: true,
        qrExpiresAt: true,
      },
    });

    expect(tx.shift.update).toHaveBeenCalledWith({
      where: { id: TEST_SHIFT_ID },
      data,
      include: { event: true },
    });
  });

  it('QR-REPO-P02: rejects a missing shift after locking', async () => {
    const { repository, tx } = setup(null);

    await expect(
      repository.update(TEST_SHIFT_ID, {
        shiftName: TEST_SHIFT_NAME,
      }),
    ).rejects.toMatchObject({
      message: QR_ERROR_MESSAGES.SHIFT_NOT_FOUND,
      extensions: {
        code: 'NOT_FOUND',
      },
    });

    expect(tx.schedule.count).not.toHaveBeenCalled();
    expect(tx.shift.update).not.toHaveBeenCalled();
  });

  it('QR-REPO-P03: allows changing start time without QR', async () => {
    const { repository, tx, updatedShift } = setup();

    const data: UpdateShiftData = {
      startTime: toDbTime(TEST_TIME.UPDATED_START),
    };

    await expect(repository.update(TEST_SHIFT_ID, data)).resolves.toEqual(updatedShift);

    expect(tx.shift.update).toHaveBeenCalledWith({
      where: { id: TEST_SHIFT_ID },
      data,
      include: { event: true },
    });
  });

  it('QR-REPO-P04: allows changing shift date without QR', async () => {
    const { repository, tx } = setup();

    const data: UpdateShiftData = {
      shiftDate: toDbDate(TEST_DATE.UPDATED),
    };

    await repository.update(TEST_SHIFT_ID, data);

    expect(tx.shift.update).toHaveBeenCalledWith({
      where: { id: TEST_SHIFT_ID },
      data,
      include: { event: true },
    });
  });

  it('QR-REPO-P05: rejects changing start time after QR generation', async () => {
    const { repository, tx } = setup(createShiftWithQR());

    await expect(
      repository.update(TEST_SHIFT_ID, {
        startTime: toDbTime(TEST_TIME.UPDATED_START),
      }),
    ).rejects.toMatchObject({
      message: QR_ERROR_MESSAGES.SHIFT_START_LOCKED,
      extensions: {
        code: 'CONFLICT',
      },
    });

    expect(tx.shift.update).not.toHaveBeenCalled();
  });

  it('QR-REPO-P06: rejects changing shift date after QR generation', async () => {
    const { repository, tx } = setup(createShiftWithQR());

    await expect(
      repository.update(TEST_SHIFT_ID, {
        shiftDate: toDbDate(TEST_DATE.UPDATED),
      }),
    ).rejects.toMatchObject({
      message: QR_ERROR_MESSAGES.SHIFT_START_LOCKED,
      extensions: {
        code: 'CONFLICT',
      },
    });

    expect(tx.shift.update).not.toHaveBeenCalled();
  });

  it('QR-REPO-P07: allows unchanged start instant', async () => {
    const { repository, tx } = setup(createShiftWithQR());

    await repository.update(TEST_SHIFT_ID, {
      shiftDate: toDbDate(TEST_DATE.ORIGINAL),
      startTime: toDbTime(TEST_TIME.START),
    });

    expect(tx.shift.update).toHaveBeenCalledTimes(1);
  });

  it('QR-REPO-P08: allows changing shift name after QR generation', async () => {
    const { repository, tx } = setup(createShiftWithQR());

    await repository.update(TEST_SHIFT_ID, {
      shiftName: TEST_SHIFT_NAME,
    });

    expect(tx.shift.update).toHaveBeenCalledWith({
      where: { id: TEST_SHIFT_ID },
      data: {
        shiftName: TEST_SHIFT_NAME,
      },
      include: { event: true },
    });
  });

  it('QR-REPO-P09: allows changing end time after QR generation', async () => {
    const { repository, tx } = setup(createShiftWithQR());

    await repository.update(TEST_SHIFT_ID, {
      endTime: toDbTime(TEST_TIME.UPDATED_END),
    });

    expect(tx.shift.update).toHaveBeenCalledTimes(1);
  });

  it('QR-REPO-P10: allows valid quota after QR generation', async () => {
    const { repository, tx } = setup(createShiftWithQR());

    await repository.update(TEST_SHIFT_ID, {
      quota: TEST_QUOTA.VALID,
    });

    expect(tx.schedule.count).toHaveBeenCalledWith({
      where: {
        shiftId: TEST_SHIFT_ID,
        isAssigned: true,
      },
    });

    expect(tx.shift.update).toHaveBeenCalledTimes(1);
  });

  it('QR-REPO-P11: preserves existing quota validation', async () => {
    const { repository, tx } = setup(createShiftWithQR());

    await expect(
      repository.update(TEST_SHIFT_ID, {
        quota: TEST_QUOTA.INVALID,
      }),
    ).rejects.toMatchObject({
      extensions: {
        code: 'BAD_USER_INPUT',
      },
    });

    expect(tx.schedule.count).toHaveBeenCalledTimes(1);
    expect(tx.shift.update).not.toHaveBeenCalled();
  });

  it('QR-REPO-P12: stops before quota validation when QR validation fails', async () => {
    const { repository, tx, operations } = setup(createShiftWithQR());

    await expect(
      repository.update(TEST_SHIFT_ID, {
        startTime: toDbTime(TEST_TIME.UPDATED_START),
        quota: TEST_QUOTA.VALID,
      }),
    ).rejects.toMatchObject({
      extensions: {
        code: 'CONFLICT',
      },
    });

    expect(operations).toEqual(['lock', 'read']);

    expect(tx.schedule.count).not.toHaveBeenCalled();
    expect(tx.shift.update).not.toHaveBeenCalled();
  });

  it('QR-REPO-P13: skips quota query when quota is omitted', async () => {
    const { repository, tx } = setup(createShiftWithQR());

    await repository.update(TEST_SHIFT_ID, {
      shiftName: TEST_SHIFT_NAME,
    });

    expect(tx.schedule.count).not.toHaveBeenCalled();
    expect(tx.shift.update).toHaveBeenCalledTimes(1);
  });

  it('QR-REPO-P14: propagates database update errors', async () => {
    const { repository, tx } = setup(createShiftWithQR());

    const databaseError = new Error('Test database failure');

    tx.shift.update.mockRejectedValueOnce(databaseError);

    await expect(
      repository.update(TEST_SHIFT_ID, {
        shiftName: TEST_SHIFT_NAME,
      }),
    ).rejects.toBe(databaseError);

    expect(tx.shift.update).toHaveBeenCalledTimes(1);
  });
});
