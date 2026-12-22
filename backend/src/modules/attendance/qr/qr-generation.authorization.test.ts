import { EventStatus } from '@prisma/client';
import { describe, expect, it } from 'vitest';

import { QR_ERROR_MESSAGES } from './qr.constants.js';

import {
  TEST_IDS,
  anonymousContext,
  createShiftRecord,
  nonOwnerContext,
  ownerContext,
  setup,
  volunteerContext,
} from './qr-generation.test-helper.js';

describe('QR generation authorization', () => {
  it('rejects unauthenticated requests', async () => {
    const { service, repository } = setup();

    await expect(service.generateQR(TEST_IDS.shift, anonymousContext)).rejects.toMatchObject({
      extensions: { code: 'UNAUTHENTICATED' },
    });

    expect(repository.withTransaction).not.toHaveBeenCalled();
    expect(repository.saveQR).not.toHaveBeenCalled();
  });

  it('rejects volunteer requests', async () => {
    const { service, repository } = setup();

    await expect(service.generateQR(TEST_IDS.shift, volunteerContext)).rejects.toMatchObject({
      extensions: { code: 'FORBIDDEN' },
    });

    expect(repository.withTransaction).not.toHaveBeenCalled();
    expect(repository.saveQR).not.toHaveBeenCalled();
  });

  it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, Number.MAX_SAFE_INTEGER + 1])(
    'rejects invalid shift ID: %s',
    async (shiftId) => {
      const { service, repository } = setup();

      await expect(service.generateQR(shiftId, ownerContext)).rejects.toMatchObject({
        message: QR_ERROR_MESSAGES.INVALID_SHIFT_ID,
        extensions: { code: 'BAD_USER_INPUT' },
      });

      expect(repository.withTransaction).not.toHaveBeenCalled();
    },
  );

  it('rejects a missing shift', async () => {
    const { service, repository } = setup(null);

    await expect(service.generateQR(TEST_IDS.shift, ownerContext)).rejects.toMatchObject({
      extensions: { code: 'NOT_FOUND' },
    });

    expect(repository.lockEvent).not.toHaveBeenCalled();
    expect(repository.saveQR).not.toHaveBeenCalled();
  });

  it('rejects a coordinator who does not own the event', async () => {
    const { service, repository } = setup();

    await expect(service.generateQR(TEST_IDS.shift, nonOwnerContext)).rejects.toMatchObject({
      message: QR_ERROR_MESSAGES.EVENT_NOT_OWNED,
      extensions: { code: 'FORBIDDEN' },
    });

    expect(repository.lockEvent).not.toHaveBeenCalled();
    expect(repository.saveQR).not.toHaveBeenCalled();
  });

  it.each([EventStatus.DRAFT, EventStatus.CANCELLED, EventStatus.COMPLETED])(
    'rejects event status: %s',
    async (status) => {
      const shift = createShiftRecord();

      const { service, repository } = setup({
        ...shift,
        event: { ...shift.event, status },
      });

      await expect(service.generateQR(TEST_IDS.shift, ownerContext)).rejects.toMatchObject({
        message: QR_ERROR_MESSAGES.EVENT_UNAVAILABLE,
        extensions: { code: 'CONFLICT' },
      });

      expect(repository.saveQR).not.toHaveBeenCalled();
    },
  );

  it.each([EventStatus.UPCOMING, EventStatus.IN_PROGRESS])(
    'accepts eligible event status: %s',
    async (status) => {
      const shift = createShiftRecord();

      const { service, repository } = setup({
        ...shift,
        event: { ...shift.event, status },
      });

      await expect(service.generateQR(TEST_IDS.shift, ownerContext)).resolves.toMatchObject({
        shiftId: TEST_IDS.shift,
        token: expect.any(String),
      });

      expect(repository.saveQR).toHaveBeenCalledOnce();
    },
  );
});
