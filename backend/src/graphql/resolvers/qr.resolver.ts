import { ShiftQrStatus, type Resolvers } from '../../generated/resolver-types.js';

import { QR_STATUS, type QRStatus } from '../../modules/attendance/qr/qr.constants.js';

import { createQRGenerationService } from '../../modules/attendance/qr/qr-generation.service.js';

import { createQRStatusService } from '../../modules/attendance/qr/qr-status.service.js';

import { createQRCheckInService } from '../../modules/attendance/qr/qr-checkin.service.js';

const QR_STATUS_MAP: Record<QRStatus, ShiftQrStatus> = {
  [QR_STATUS.NOT_AVAILABLE]: ShiftQrStatus.NotAvailable,
  [QR_STATUS.AVAILABLE]: ShiftQrStatus.Available,
  [QR_STATUS.ACTIVE]: ShiftQrStatus.Active,
  [QR_STATUS.EXPIRED]: ShiftQrStatus.Expired,
  [QR_STATUS.UNAVAILABLE]: ShiftQrStatus.Unavailable,
};

export const qrResolver: Pick<Resolvers, 'Query' | 'Mutation'> = {
  Query: {
    shiftQRStatus: async (_parent, args, context) => {
      const service = createQRStatusService(context.prisma);

      const state = await service.getQRStatus(args.shiftId, context);

      return {
        shiftId: state.shiftId,
        status: QR_STATUS_MAP[state.status],
        opensAt: state.opensAt.toISOString(),
        expiresAt: state.expiresAt.toISOString(),
        serverTime: state.serverTime.toISOString(),
      };
    },
  },

  Mutation: {
    generateShiftQR: async (_parent, args, context) => {
      const service = createQRGenerationService(context.prisma);

      const session = await service.generateQR(args.shiftId, context);

      return {
        shiftId: session.shiftId,
        token: session.token,
        opensAt: session.opensAt.toISOString(),
        expiresAt: session.expiresAt.toISOString(),
        serverTime: session.serverTime.toISOString(),
      };
    },

    checkInWithQR: async (_parent, args, context) => {
      const service = createQRCheckInService(context.prisma);

      return service.checkIn(args.token, context);
    },
  },
};
