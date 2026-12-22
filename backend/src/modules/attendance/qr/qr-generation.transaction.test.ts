import { EventStatus } from '@prisma/client';
import { describe, expect, it } from 'vitest';

import { QR_ERROR_MESSAGES } from './qr.constants.js';

import {
  TEST_IDS,
  TEST_TIME,
  TEST_TOKEN,
  createExistingQRShift,
  createShiftRecord,
  ownerContext,
  setup,
} from './qr-generation.test-helper.js';

describe('QR generation transaction', () => {
  it('locks event before shift and re-reads before saving', async () => {
    const { service, repository, tx } = setup();

    await service.generateQR(TEST_IDS.shift, ownerContext);

    expect(repository.withTransaction).toHaveBeenCalledOnce();

    expect(repository.findShift).toHaveBeenCalledTimes(2);

    expect(repository.findShift).toHaveBeenNthCalledWith(1, tx, TEST_IDS.shift);

    expect(repository.findShift).toHaveBeenNthCalledWith(2, tx, TEST_IDS.shift);

    expect(repository.lockEvent).toHaveBeenCalledWith(tx, TEST_IDS.event);

    expect(repository.lockShift).toHaveBeenCalledWith(tx, TEST_IDS.shift);

    const actualOrder = [
      repository.findShift.mock.invocationCallOrder[0],
      repository.lockEvent.mock.invocationCallOrder[0],
      repository.lockShift.mock.invocationCallOrder[0],
      repository.findShift.mock.invocationCallOrder[1],
      repository.saveQR.mock.invocationCallOrder[0],
    ];

    expect(actualOrder).toEqual([...actualOrder].sort((a, b) => a - b));
  });

  it('reuses QR created before acquiring the lock', async () => {
    const { service, repository } = setup();

    repository.findShift
      .mockResolvedValueOnce(createShiftRecord())
      .mockResolvedValueOnce(createExistingQRShift());

    const result = await service.generateQR(TEST_IDS.shift, ownerContext);

    expect(result.token).toBe(TEST_TOKEN);
    expect(repository.saveQR).not.toHaveBeenCalled();
  });

  it('rejects a shift removed before re-reading', async () => {
    const { service, repository } = setup();

    repository.findShift.mockResolvedValueOnce(createShiftRecord()).mockResolvedValueOnce(null);

    await expect(service.generateQR(TEST_IDS.shift, ownerContext)).rejects.toMatchObject({
      extensions: { code: 'NOT_FOUND' },
    });

    expect(repository.saveQR).not.toHaveBeenCalled();
  });

  it('revalidates ownership after acquiring locks', async () => {
    const shift = createShiftRecord();
    const { service, repository } = setup();

    repository.findShift.mockResolvedValueOnce(shift).mockResolvedValueOnce({
      ...shift,
      event: {
        ...shift.event,
        coordinatorId: TEST_IDS.otherCoordinator,
      },
    });

    await expect(service.generateQR(TEST_IDS.shift, ownerContext)).rejects.toMatchObject({
      extensions: { code: 'FORBIDDEN' },
    });

    expect(repository.saveQR).not.toHaveBeenCalled();
  });

  it('rejects an event cancelled before re-reading', async () => {
    const shift = createShiftRecord();
    const { service, repository } = setup();

    repository.findShift.mockResolvedValueOnce(shift).mockResolvedValueOnce({
      ...shift,
      event: {
        ...shift.event,
        status: EventStatus.CANCELLED,
      },
    });

    await expect(service.generateQR(TEST_IDS.shift, ownerContext)).rejects.toMatchObject({
      message: QR_ERROR_MESSAGES.EVENT_UNAVAILABLE,
      extensions: { code: 'CONFLICT' },
    });

    expect(repository.saveQR).not.toHaveBeenCalled();
  });

  it('rejects when the conditional update affects no rows', async () => {
    const { service, repository } = setup();

    repository.saveQR.mockResolvedValue({ count: 0 });

    await expect(service.generateQR(TEST_IDS.shift, ownerContext)).rejects.toMatchObject({
      message: QR_ERROR_MESSAGES.QR_SAVE_FAILED,
      extensions: { code: 'CONFLICT' },
    });
  });

  it('rejects when QR expires during generation', async () => {
    const { service, repository, clock } = setup();

    clock
      .mockReturnValueOnce(new Date(TEST_TIME.beforeExpiry))
      .mockReturnValueOnce(new Date(TEST_TIME.expiresAt));

    await expect(service.generateQR(TEST_IDS.shift, ownerContext)).rejects.toMatchObject({
      message: QR_ERROR_MESSAGES.QR_EXPIRED,
      extensions: { code: 'CONFLICT' },
    });

    expect(repository.saveQR).toHaveBeenCalledOnce();
  });

  it('propagates database errors', async () => {
    const { service, repository } = setup();

    const error = new Error('Database unavailable');

    repository.saveQR.mockRejectedValue(error);

    await expect(service.generateQR(TEST_IDS.shift, ownerContext)).rejects.toThrow(error);
  });
});
