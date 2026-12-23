import { EventStatus, type PrismaClient } from '@prisma/client';
import { describe, expect, it } from 'vitest';

import { QR_ERROR_MESSAGES, QR_STATUS } from './qr.constants.js';

import {
  TEST_IDS,
  TEST_TIME,
  TEST_TOKEN,
  anonymousContext,
  nonOwnerContext,
  ownerContext,
  volunteerContext,
  createShiftRecord,
  createExistingQRShift,
  setup,
} from './qr-generation.test-helper.js';

import type { QRRepository, QRShiftRecord } from './qr.repository.js';

import { createQRStatusService } from './qr-status.service.js';

function setupStatus(
  shift: QRShiftRecord | null = createShiftRecord(),
  now: Date = new Date(TEST_TIME.active),
) {
  const { repository, clock } = setup(shift, now);

  const prisma = {} as PrismaClient;

  const service = createQRStatusService(prisma, repository as unknown as QRRepository, clock);

  return {
    service,
    repository,
    clock,
    prisma,
  };
}

describe('QR Status Service', () => {
  describe('Authentication and Authorization', () => {
    it('rejects unauthenticated users', async () => {
      const { service, repository } = setupStatus();

      await expect(service.getQRStatus(TEST_IDS.shift, anonymousContext)).rejects.toMatchObject({
        extensions: {
          code: 'UNAUTHENTICATED',
        },
      });

      expect(repository.findShift).not.toHaveBeenCalled();
    });

    it('rejects volunteers', async () => {
      const { service, repository } = setupStatus();

      await expect(service.getQRStatus(TEST_IDS.shift, volunteerContext)).rejects.toMatchObject({
        message: QR_ERROR_MESSAGES.COORDINATOR_REQUIRED,
        extensions: {
          code: 'FORBIDDEN',
        },
      });

      expect(repository.findShift).not.toHaveBeenCalled();
    });

    it('rejects coordinators who do not own the event', async () => {
      const { service } = setupStatus();

      await expect(service.getQRStatus(TEST_IDS.shift, nonOwnerContext)).rejects.toMatchObject({
        message: QR_ERROR_MESSAGES.EVENT_NOT_OWNED,
        extensions: {
          code: 'FORBIDDEN',
        },
      });
    });
  });

  describe('Input Validation', () => {
    it.each([
      0,
      -1,
      1.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      Number.MAX_SAFE_INTEGER + 1,
    ])('rejects invalid shift ID: %s', async (shiftId) => {
      const { service, repository } = setupStatus();

      await expect(service.getQRStatus(shiftId, ownerContext)).rejects.toMatchObject({
        message: QR_ERROR_MESSAGES.INVALID_SHIFT_ID,
        extensions: {
          code: 'BAD_USER_INPUT',
        },
      });

      expect(repository.findShift).not.toHaveBeenCalled();
    });

    it('rejects a shift that does not exist', async () => {
      const { service } = setupStatus(null);

      await expect(service.getQRStatus(TEST_IDS.shift, ownerContext)).rejects.toMatchObject({
        message: QR_ERROR_MESSAGES.SHIFT_NOT_FOUND,
        extensions: {
          code: 'NOT_FOUND',
        },
      });
    });
  });

  describe('Event Status', () => {
    it.each([EventStatus.DRAFT, EventStatus.CANCELLED, EventStatus.COMPLETED])(
      'returns UNAVAILABLE for %s events',
      async (status) => {
        const shift = createShiftRecord();

        shift.event.status = status;

        const { service } = setupStatus(shift);

        const result = await service.getQRStatus(TEST_IDS.shift, ownerContext);

        expect(result.status).toBe(QR_STATUS.UNAVAILABLE);
      },
    );

    it('returns UNAVAILABLE when an event with an active QR is cancelled', async () => {
      const shift = createExistingQRShift();

      shift.event.status = EventStatus.CANCELLED;

      const { service } = setupStatus(shift);

      const result = await service.getQRStatus(TEST_IDS.shift, ownerContext);

      expect(result.status).toBe(QR_STATUS.UNAVAILABLE);
    });
  });

  describe('QR Lifecycle and Time Boundaries', () => {
    it('returns NOT_AVAILABLE before the QR window opens', async () => {
      const { service } = setupStatus(createShiftRecord(), new Date(TEST_TIME.beforeOpen));

      const result = await service.getQRStatus(TEST_IDS.shift, ownerContext);

      expect(result.status).toBe(QR_STATUS.NOT_AVAILABLE);
    });

    it('returns AVAILABLE exactly when the QR window opens', async () => {
      const { service } = setupStatus(createShiftRecord(), new Date(TEST_TIME.opensAt));

      const result = await service.getQRStatus(TEST_IDS.shift, ownerContext);

      expect(result.status).toBe(QR_STATUS.AVAILABLE);
    });

    it('returns AVAILABLE inside the window without a token', async () => {
      const { service } = setupStatus();

      const result = await service.getQRStatus(TEST_IDS.shift, ownerContext);

      expect(result.status).toBe(QR_STATUS.AVAILABLE);
    });

    it('returns ACTIVE when a valid QR already exists', async () => {
      const { service } = setupStatus(createExistingQRShift());

      const result = await service.getQRStatus(TEST_IDS.shift, ownerContext);

      expect(result.status).toBe(QR_STATUS.ACTIVE);
    });

    it('returns ACTIVE one millisecond before expiry', async () => {
      const { service } = setupStatus(createExistingQRShift(), new Date(TEST_TIME.beforeExpiry));

      const result = await service.getQRStatus(TEST_IDS.shift, ownerContext);

      expect(result.status).toBe(QR_STATUS.ACTIVE);
    });

    it('returns EXPIRED exactly at the expiry time', async () => {
      const { service } = setupStatus(createExistingQRShift(), new Date(TEST_TIME.expiresAt));

      const result = await service.getQRStatus(TEST_IDS.shift, ownerContext);

      expect(result.status).toBe(QR_STATUS.EXPIRED);
    });

    it('returns EXPIRED after the expiry time', async () => {
      const { service } = setupStatus(createExistingQRShift(), new Date(TEST_TIME.afterExpiry));

      const result = await service.getQRStatus(TEST_IDS.shift, ownerContext);

      expect(result.status).toBe(QR_STATUS.EXPIRED);
    });

    it('returns EXPIRED even if a QR was never generated', async () => {
      const { service } = setupStatus(createShiftRecord(), new Date(TEST_TIME.expiresAt));

      const result = await service.getQRStatus(TEST_IDS.shift, ownerContext);

      expect(result.status).toBe(QR_STATUS.EXPIRED);
    });

    it('supports QR availability for IN_PROGRESS events', async () => {
      const shift = createShiftRecord();

      shift.event.status = EventStatus.IN_PROGRESS;

      const { service } = setupStatus(shift);

      const result = await service.getQRStatus(TEST_IDS.shift, ownerContext);

      expect(result.status).toBe(QR_STATUS.AVAILABLE);
    });

    it('prioritizes unavailable event status over expiry', async () => {
      const shift = createExistingQRShift();

      shift.event.status = EventStatus.CANCELLED;

      const { service } = setupStatus(shift, new Date(TEST_TIME.afterExpiry));

      const result = await service.getQRStatus(TEST_IDS.shift, ownerContext);

      expect(result.status).toBe(QR_STATUS.UNAVAILABLE);
    });
  });

  describe('Stored QR Consistency', () => {
    const invalidStates: Array<{
      name: string;
      overrides: Partial<QRShiftRecord>;
    }> = [
      {
        name: 'token without expiry',
        overrides: {
          qrToken: TEST_TOKEN,
          qrExpiresAt: null,
        },
      },
      {
        name: 'expiry without token',
        overrides: {
          qrToken: null,
          qrExpiresAt: new Date(TEST_TIME.expiresAt),
        },
      },
      {
        name: 'empty token',
        overrides: {
          qrToken: '',
          qrExpiresAt: new Date(TEST_TIME.expiresAt),
        },
      },
      {
        name: 'whitespace token',
        overrides: {
          qrToken: '   ',
          qrExpiresAt: new Date(TEST_TIME.expiresAt),
        },
      },
      {
        name: 'incorrect expiry',
        overrides: {
          qrToken: TEST_TOKEN,
          qrExpiresAt: new Date(TEST_TIME.afterExpiry),
        },
      },
    ];

    it.each(invalidStates)('rejects inconsistent QR state: $name', async ({ overrides }) => {
      const shift = createShiftRecord(overrides);

      const { service, repository } = setupStatus(shift);

      await expect(service.getQRStatus(TEST_IDS.shift, ownerContext)).rejects.toMatchObject({
        message: QR_ERROR_MESSAGES.INVALID_QR_STATE,
        extensions: {
          code: 'CONFLICT',
        },
      });

      expect(repository.saveQR).not.toHaveBeenCalled();
    });
  });

  describe('Read-only Behavior and Response', () => {
    it('reads the requested shift using the Prisma client', async () => {
      const { service, repository, prisma } = setupStatus();

      await service.getQRStatus(TEST_IDS.shift, ownerContext);

      expect(repository.findShift).toHaveBeenCalledTimes(1);

      expect(repository.findShift).toHaveBeenCalledWith(prisma, TEST_IDS.shift);
    });

    it('does not start a transaction or acquire row locks', async () => {
      const { service, repository } = setupStatus();

      await service.getQRStatus(TEST_IDS.shift, ownerContext);

      expect(repository.withTransaction).not.toHaveBeenCalled();
      expect(repository.lockEvent).not.toHaveBeenCalled();
      expect(repository.lockShift).not.toHaveBeenCalled();
    });

    it('does not generate or save a QR when status is AVAILABLE', async () => {
      const { service, repository } = setupStatus();

      const result = await service.getQRStatus(TEST_IDS.shift, ownerContext);

      expect(result.status).toBe(QR_STATUS.AVAILABLE);

      expect(repository.saveQR).not.toHaveBeenCalled();
    });

    it('returns the correct shift ID and server time window', async () => {
      const { service, clock } = setupStatus();

      const result = await service.getQRStatus(TEST_IDS.shift, ownerContext);

      expect(result).toEqual({
        shiftId: TEST_IDS.shift,
        status: QR_STATUS.AVAILABLE,
        opensAt: new Date(TEST_TIME.opensAt),
        expiresAt: new Date(TEST_TIME.expiresAt),
        serverTime: new Date(TEST_TIME.active),
      });

      expect(clock).toHaveBeenCalledTimes(1);
    });

    it('does not expose the existing QR token or modify it', async () => {
      const shift = createExistingQRShift();

      const { service, repository } = setupStatus(shift);

      const result = await service.getQRStatus(TEST_IDS.shift, ownerContext);

      expect(result.status).toBe(QR_STATUS.ACTIVE);

      expect(result).not.toHaveProperty('token');
      expect(result).not.toHaveProperty('qrToken');

      expect(shift.qrToken).toBe(TEST_TOKEN);

      expect(shift.qrExpiresAt).toEqual(new Date(TEST_TIME.expiresAt));

      expect(repository.saveQR).not.toHaveBeenCalled();
    });
  });
});
