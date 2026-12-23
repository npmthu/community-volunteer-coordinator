import { describe, expect, it } from 'vitest';

import { QR_ERROR_MESSAGES, QR_TOKEN_BYTES } from './qr.constants.js';

import {
  TEST_IDS,
  TEST_TIME,
  TEST_TOKEN,
  createExistingQRShift,
  createShiftRecord,
  ownerContext,
  setup,
} from './qr-generation.test-helper.js';

describe('QR generation lifecycle', () => {
  it.each([TEST_TIME.opensAt, TEST_TIME.active, TEST_TIME.beforeExpiry])(
    'generates QR within the window: %s',
    async (time) => {
      const { service, repository, tx } = setup(createShiftRecord(), new Date(time));

      const result = await service.generateQR(TEST_IDS.shift, ownerContext);

      expect(result.shiftId).toBe(TEST_IDS.shift);
      expect(result.token).toHaveLength(QR_TOKEN_BYTES * 2);
      expect(result.token).toMatch(/^[a-f0-9]+$/);

      expect(result.opensAt).toEqual(new Date(TEST_TIME.opensAt));

      expect(result.expiresAt).toEqual(new Date(TEST_TIME.expiresAt));

      expect(result.serverTime).toEqual(new Date(time));

      expect(repository.saveQR).toHaveBeenCalledExactlyOnceWith(
        tx,
        TEST_IDS.shift,
        result.token,
        new Date(TEST_TIME.expiresAt),
      );
    },
  );

  it.each([
    [TEST_TIME.beforeOpen, QR_ERROR_MESSAGES.WINDOW_NOT_OPEN],
    [TEST_TIME.expiresAt, QR_ERROR_MESSAGES.QR_EXPIRED],
    [TEST_TIME.afterExpiry, QR_ERROR_MESSAGES.QR_EXPIRED],
  ])('rejects generation outside the window: %s', async (time, message) => {
    const { service, repository } = setup(createShiftRecord(), new Date(time));

    await expect(service.generateQR(TEST_IDS.shift, ownerContext)).rejects.toMatchObject({
      message,
      extensions: { code: 'CONFLICT' },
    });

    expect(repository.saveQR).not.toHaveBeenCalled();
  });

  it('reuses an existing valid QR', async () => {
    const { service, repository } = setup(createExistingQRShift());

    const result = await service.generateQR(TEST_IDS.shift, ownerContext);

    expect(result.token).toBe(TEST_TOKEN);

    expect(result.expiresAt).toEqual(new Date(TEST_TIME.expiresAt));

    expect(repository.saveQR).not.toHaveBeenCalled();
  });

  it('does not regenerate an expired QR', async () => {
    const { service, repository } = setup(createExistingQRShift(), new Date(TEST_TIME.expiresAt));

    await expect(service.generateQR(TEST_IDS.shift, ownerContext)).rejects.toMatchObject({
      message: QR_ERROR_MESSAGES.QR_EXPIRED,
      extensions: { code: 'CONFLICT' },
    });

    expect(repository.saveQR).not.toHaveBeenCalled();
  });

  it.each([
    {
      qrToken: TEST_TOKEN,
      qrExpiresAt: null,
    },
    {
      qrToken: null,
      qrExpiresAt: new Date(TEST_TIME.expiresAt),
    },
    {
      qrToken: TEST_TOKEN,
      qrExpiresAt: new Date(TEST_TIME.afterExpiry),
    },
    {
      qrToken: '',
      qrExpiresAt: new Date(TEST_TIME.expiresAt),
    },
    {
      qrToken: '   ',
      qrExpiresAt: new Date(TEST_TIME.expiresAt),
    },
  ])('rejects inconsistent stored QR: %j', async (fields) => {
    const { service, repository } = setup(createShiftRecord(fields));

    await expect(service.generateQR(TEST_IDS.shift, ownerContext)).rejects.toMatchObject({
      message: QR_ERROR_MESSAGES.INVALID_QR_STATE,
      extensions: { code: 'CONFLICT' },
    });

    expect(repository.saveQR).not.toHaveBeenCalled();
  });
});
