import {
  AttendanceStatus,
  DeliveryStatus,
  NotificationType,
  PrismaClient,
  UserRole,
} from '@prisma/client';
import { z } from 'zod';
import { badUserInput, forbidden, notFound, unauthenticated } from '../../lib/errors.js';
import { sendNotificationEmail } from '../../lib/mailer.js';
import { parseInput } from '../../lib/validation.js';

export interface AuthUser {
  userId: number;
  role: UserRole;
  email: string;
}

const eventIdSchema = z.object({
  eventId: z.number().int().positive('eventId must be a positive integer.'),
});

const recipientsPreviewSchema = z.object({
  eventId: z.number().int().positive('eventId must be a positive integer.'),
  type: z.nativeEnum(NotificationType),
});

const sendEventEmailSchema = z.object({
  eventId: z.number().int().positive('eventId must be a positive integer.'),
  type: z.nativeEnum(NotificationType),
  subject: z.string().trim().min(1, 'Subject is required.').max(150, 'Subject max 150 chars.'),
  message: z.string().trim().min(1, 'Message is required.'),
  volunteerIds: z.array(z.number().int().positive()).optional(),
});

function requireCoordinator(currentUser: AuthUser | null | undefined): AuthUser {
  if (!currentUser) {
    throw unauthenticated('Unauthorized');
  }
  if (currentUser.role !== UserRole.COORDINATOR) {
    throw forbidden('Only coordinators can access the communication dashboard.');
  }
  return currentUser;
}

async function ensureEventOwnership(prisma: PrismaClient, eventId: number, currentUserId: number) {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { id: true, coordinatorId: true },
  });

  if (!event) {
    throw notFound('Event not found.');
  }

  if (event.coordinatorId !== currentUserId) {
    throw forbidden('You do not have permission to manage this event.');
  }

  return event;
}

async function findEligibleVolunteers(
  prisma: PrismaClient,
  eventId: number,
  type: NotificationType,
  volunteerIds?: number[],
) {
  const schedules = await prisma.schedule.findMany({
    where: {
      isAssigned: true,
      shift: { eventId },
      ...(volunteerIds && volunteerIds.length > 0 ? { volunteerId: { in: volunteerIds } } : {}),
      ...(type === NotificationType.THANK_YOU
        ? { attendance: { status: AttendanceStatus.PRESENT } }
        : {}),
    },
    select: {
      volunteer: {
        select: {
          id: true,
          fullName: true,
          email: true,
        },
      },
    },
  });

  // Loại bỏ trùng lặp nếu 1 volunteer đăng ký nhiều ca trong cùng 1 event
  const uniqueMap = new Map<number, { volunteerId: number; fullName: string; email: string }>();
  for (const row of schedules) {
    const v = row.volunteer;
    if (!uniqueMap.has(v.id)) {
      uniqueMap.set(v.id, {
        volunteerId: v.id,
        fullName: v.fullName,
        email: v.email,
      });
    }
  }

  return Array.from(uniqueMap.values());
}

function mapNotificationLog(notification: {
  id: number;
  eventId: number;
  coordinatorId: number | null;
  subject: string;
  message: string;
  type: NotificationType | null;
  createdAt: Date;
  recipients: Array<{
    recipientId: number;
    deliveryStatus: DeliveryStatus | null;
    sentAt: Date | null;
    failureReason: string | null;
    recipient: { fullName: string; email: string };
  }>;
}) {
  if (notification.coordinatorId === null || notification.type === null) {
    throw new Error('Invalid email notification.');
  }

  const sentCount = notification.recipients.filter(
    (r) => r.deliveryStatus === DeliveryStatus.SENT,
  ).length;
  const failedCount = notification.recipients.filter(
    (r) => r.deliveryStatus === DeliveryStatus.FAILED,
  ).length;

  return {
    id: notification.id,
    eventId: notification.eventId,
    coordinatorId: notification.coordinatorId,
    subject: notification.subject,
    message: notification.message,
    type: notification.type,
    createdAt: notification.createdAt.toISOString(),
    totalRecipients: notification.recipients.length,
    sentCount,
    failedCount,
    recipients: notification.recipients.map((r) => ({
      volunteerId: r.recipientId,
      fullName: r.recipient.fullName,
      email: r.recipient.email,
      deliveryStatus: (() => {
        if (r.deliveryStatus === null) {
          throw new Error('Invalid email delivery status.');
        }
        return r.deliveryStatus;
      })(),
      sentAt: r.sentAt ? r.sentAt.toISOString() : null,
      failureReason: r.failureReason,
    })),
  };
}

export function createCommunicationsService(prisma: PrismaClient) {
  return {
    async listEligibleRecipients(
      args: { eventId: number; type: NotificationType },
      currentUser: AuthUser | null | undefined,
    ) {
      const coordinator = requireCoordinator(currentUser);
      const { eventId, type } = parseInput(
        recipientsPreviewSchema,
        args,
        'Invalid recipient filter input.',
      );
      await ensureEventOwnership(prisma, eventId, coordinator.userId);
      return findEligibleVolunteers(prisma, eventId, type);
    },

    async listEventCommunications(
      args: { eventId: number },
      currentUser: AuthUser | null | undefined,
    ) {
      const coordinator = requireCoordinator(currentUser);
      const { eventId } = parseInput(eventIdSchema, args, 'Invalid eventId.');
      await ensureEventOwnership(prisma, eventId, coordinator.userId);

      const notifications = await prisma.notification.findMany({
        where: {
          eventId,
          coordinatorId: { not: null },
          type: { not: null },
          recipients: {
            some: { deliveryStatus: { not: null } },
          },
        },
        orderBy: { createdAt: 'desc' },
        include: {
          recipients: {
            where: { deliveryStatus: { not: null } },
            include: {
              recipient: {
                select: { fullName: true, email: true },
              },
            },
          },
        },
      });

      return notifications.map(mapNotificationLog);
    },

    async sendEventEmail(
      rawInput: {
        eventId: number;
        type: NotificationType;
        subject: string;
        message: string;
        volunteerIds?: number[] | null;
      },
      currentUser: AuthUser | null | undefined,
    ) {
      const coordinator = requireCoordinator(currentUser);
      const input = parseInput(
        sendEventEmailSchema,
        {
          ...rawInput,
          volunteerIds: rawInput.volunteerIds ?? undefined,
        },
        'Invalid email input.',
      );

      if (rawInput.volunteerIds && rawInput.volunteerIds.length === 0) {
        throw badUserInput('volunteerIds must not be empty when provided.');
      }

      await ensureEventOwnership(prisma, input.eventId, coordinator.userId);

      const recipients = await findEligibleVolunteers(
        prisma,
        input.eventId,
        input.type,
        input.volunteerIds,
      );

      if (recipients.length === 0) {
        throw badUserInput(
          input.type === NotificationType.THANK_YOU
            ? 'No attended volunteers found for this event.'
            : 'No assigned volunteers found for this event.',
        );
      }

      const notification = await prisma.notification.create({
        data: {
          coordinatorId: coordinator.userId,
          eventId: input.eventId,
          subject: input.subject,
          message: input.message,
          type: input.type,
          recipients: {
            create: recipients.map((r) => ({
              recipientId: r.volunteerId,
              deliveryStatus: DeliveryStatus.PENDING,
            })),
          },
        },
        include: {
          recipients: {
            include: {
              recipient: { select: { fullName: true, email: true } },
            },
          },
        },
      });

      for (const recipient of recipients) {
        try {
          if (process.env.NODE_ENV !== 'test') {
            await sendNotificationEmail({
              to: recipient.email,
              fullName: recipient.fullName,
              subject: input.subject,
              message: input.message,
            });
          }

          await prisma.notificationRecipient.update({
            where: {
              notificationId_recipientId: {
                notificationId: notification.id,
                recipientId: recipient.volunteerId,
              },
            },
            data: {
              deliveryStatus: DeliveryStatus.SENT,
              sentAt: new Date(),
              failureReason: null,
            },
          });
        } catch (error) {
          const reason = error instanceof Error ? error.message : 'Failed to send email.';
          await prisma.notificationRecipient.update({
            where: {
              notificationId_recipientId: {
                notificationId: notification.id,
                recipientId: recipient.volunteerId,
              },
            },
            data: {
              deliveryStatus: DeliveryStatus.FAILED,
              failureReason: reason.slice(0, 500),
            },
          });
        }
      }

      const updated = await prisma.notification.findUniqueOrThrow({
        where: { id: notification.id },
        include: {
          recipients: {
            include: {
              recipient: { select: { fullName: true, email: true } },
            },
          },
        },
      });

      return mapNotificationLog(updated);
    },
  };
}
