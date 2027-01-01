import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GraphQLError } from 'graphql';
import type { PrismaClient } from '@prisma/client';

import { ShiftQrStatus } from '../../generated/resolver-types.js';

import {
  QR_STATUS,
  QR_ERROR_MESSAGES,
  type QRStatus,
} from '../../modules/attendance/qr/qr.constants.js';

import {
  TEST_IDS,
  TEST_TIME,
  TEST_TOKEN,
  ownerContext,
} from '../../modules/attendance/qr/qr-generation.test-helper.js';

import {
  createQRStatusService,
  type QRStatusService,
} from '../../modules/attendance/qr/qr-status.service.js';

import {
  createQRGenerationService,
  type QRGenerationService,
} from '../../modules/attendance/qr/qr-generation.service.js';

import { qrResolver } from './qr.resolver.js';

vi.mock('../../modules/attendance/qr/qr-status.service.js', () => ({
  createQRStatusService: vi.fn(),
}));

vi.mock('../../modules/attendance/qr/qr-generation.service.js', () => ({
  createQRGenerationService: vi.fn(),
}));

type ResolverFn = (parent: unknown, args: unknown, context: unknown) => unknown;

function invoke(resolver: unknown, args: unknown, context: unknown) {
  if (typeof resolver !== 'function') {
    throw new Error('Expected a resolver function.');
  }

  return (resolver as ResolverFn)({}, args, context);
}

function createTimeFixture() {
  return {
    opensAt: new Date(TEST_TIME.opensAt),
    expiresAt: new Date(TEST_TIME.expiresAt),
    serverTime: new Date(TEST_TIME.active),
  };
}

function createStatusFixture(status: QRStatus = QR_STATUS.AVAILABLE) {
  return {
    shiftId: TEST_IDS.shift,
    status,
    ...createTimeFixture(),
  };
}

function createSessionFixture() {
  return {
    shiftId: TEST_IDS.shift,
    token: TEST_TOKEN,
    ...createTimeFixture(),
  };
}

describe('QR Resolver', () => {
  const mockStatusService = {
    getQRStatus: vi.fn<QRStatusService['getQRStatus']>(),
  };

  const mockGenerationService = {
    generateQR: vi.fn<QRGenerationService['generateQR']>(),
  };

  const baseContext = {
    prisma: {} as PrismaClient,
    ...ownerContext,
  };

  const args = {
    shiftId: TEST_IDS.shift,
  };

  beforeEach(() => {
    vi.resetAllMocks();

    vi.mocked(createQRStatusService).mockReturnValue(mockStatusService);

    vi.mocked(createQRGenerationService).mockReturnValue(mockGenerationService);
  });

  describe('Query: shiftQRStatus', () => {
    const statusCases: Array<{
      serviceStatus: QRStatus;
      graphqlStatus: ShiftQrStatus;
    }> = [
      {
        serviceStatus: QR_STATUS.NOT_AVAILABLE,
        graphqlStatus: ShiftQrStatus.NotAvailable,
      },
      {
        serviceStatus: QR_STATUS.AVAILABLE,
        graphqlStatus: ShiftQrStatus.Available,
      },
      {
        serviceStatus: QR_STATUS.ACTIVE,
        graphqlStatus: ShiftQrStatus.Active,
      },
      {
        serviceStatus: QR_STATUS.EXPIRED,
        graphqlStatus: ShiftQrStatus.Expired,
      },
      {
        serviceStatus: QR_STATUS.UNAVAILABLE,
        graphqlStatus: ShiftQrStatus.Unavailable,
      },
    ];

    it.each(statusCases)(
      'maps $serviceStatus to the GraphQL enum',
      async ({ serviceStatus, graphqlStatus }) => {
        mockStatusService.getQRStatus.mockResolvedValue(createStatusFixture(serviceStatus));

        const result = await invoke(qrResolver.Query?.shiftQRStatus, args, baseContext);

        expect(result).toEqual({
          shiftId: TEST_IDS.shift,
          status: graphqlStatus,
          opensAt: TEST_TIME.opensAt,
          expiresAt: TEST_TIME.expiresAt,
          serverTime: TEST_TIME.active,
        });

        expect(result).not.toHaveProperty('token');
      },
    );

    it('delegates the query with the correct Prisma client and context', async () => {
      mockStatusService.getQRStatus.mockResolvedValue(createStatusFixture());

      await invoke(qrResolver.Query?.shiftQRStatus, args, baseContext);

      expect(createQRStatusService).toHaveBeenCalledTimes(1);

      expect(createQRStatusService).toHaveBeenCalledWith(baseContext.prisma);

      expect(mockStatusService.getQRStatus).toHaveBeenCalledTimes(1);

      expect(mockStatusService.getQRStatus).toHaveBeenCalledWith(TEST_IDS.shift, baseContext);

      expect(createQRGenerationService).not.toHaveBeenCalled();
    });

    it('propagates errors from the QR status service', async () => {
      const error = new GraphQLError(QR_ERROR_MESSAGES.EVENT_NOT_OWNED, {
        extensions: {
          code: 'FORBIDDEN',
        },
      });

      mockStatusService.getQRStatus.mockRejectedValue(error);

      await expect(invoke(qrResolver.Query?.shiftQRStatus, args, baseContext)).rejects.toBe(error);
    });
  });

  describe('Mutation: generateShiftQR', () => {
    it('returns the token and ISO date strings', async () => {
      mockGenerationService.generateQR.mockResolvedValue(createSessionFixture());

      const result = await invoke(qrResolver.Mutation?.generateShiftQR, args, baseContext);

      expect(result).toEqual({
        shiftId: TEST_IDS.shift,
        token: TEST_TOKEN,
        opensAt: TEST_TIME.opensAt,
        expiresAt: TEST_TIME.expiresAt,
        serverTime: TEST_TIME.active,
      });
    });

    it('delegates the mutation with the correct Prisma client and context', async () => {
      mockGenerationService.generateQR.mockResolvedValue(createSessionFixture());

      await invoke(qrResolver.Mutation?.generateShiftQR, args, baseContext);

      expect(createQRGenerationService).toHaveBeenCalledTimes(1);

      expect(createQRGenerationService).toHaveBeenCalledWith(baseContext.prisma);

      expect(mockGenerationService.generateQR).toHaveBeenCalledTimes(1);

      expect(mockGenerationService.generateQR).toHaveBeenCalledWith(TEST_IDS.shift, baseContext);

      expect(createQRStatusService).not.toHaveBeenCalled();
    });

    it('propagates errors from the QR generation service', async () => {
      const error = new GraphQLError(QR_ERROR_MESSAGES.QR_EXPIRED, {
        extensions: {
          code: 'CONFLICT',
        },
      });

      mockGenerationService.generateQR.mockRejectedValue(error);

      await expect(invoke(qrResolver.Mutation?.generateShiftQR, args, baseContext)).rejects.toBe(
        error,
      );
    });
  });
});
