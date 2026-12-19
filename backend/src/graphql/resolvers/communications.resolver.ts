import { NotificationType } from '@prisma/client';
import type {
  DeliveryStatus as GqlDeliveryStatus,
  NotificationType as GqlNotificationType,
  Resolvers,
} from '../../generated/resolver-types.js';
import { createCommunicationsService } from '../../modules/communications/communications.service.js';

function mapCommunicationLogToGql<
  T extends {
    type: string;
    recipients: Array<{ deliveryStatus: string }>;
  },
>(log: T) {
  return {
    ...log,
    type: log.type as GqlNotificationType,
    recipients: log.recipients.map((r) => ({
      ...r,
      deliveryStatus: r.deliveryStatus as GqlDeliveryStatus,
    })),
  };
}

export const communicationsResolver: Resolvers = {
  Query: {
    eventCommunicationRecipients: (_parent, args, { prisma, currentUser }) =>
      createCommunicationsService(prisma).listEligibleRecipients(
        {
          eventId: args.eventId,
          type: args.type as NotificationType,
        },
        currentUser,
      ),

    eventCommunications: async (_parent, args, { prisma, currentUser }) => {
      const logs = await createCommunicationsService(prisma).listEventCommunications(
        { eventId: args.eventId },
        currentUser,
      );
      return logs.map(mapCommunicationLogToGql);
    },
  },

  Mutation: {
    sendEventEmail: async (_parent, args, { prisma, currentUser }) => {
      const log = await createCommunicationsService(prisma).sendEventEmail(
        {
          eventId: args.input.eventId,
          type: args.input.type as NotificationType,
          subject: args.input.subject,
          message: args.input.message,
          volunteerIds: args.input.volunteerIds ?? undefined,
        },
        currentUser,
      );
      return mapCommunicationLogToGql(log);
    },
  },
};
