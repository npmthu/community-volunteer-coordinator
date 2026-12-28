import crypto from 'node:crypto';
import type { PrismaClient } from '@prisma/client';
import { badUserInput, conflict, notFound } from '../../lib/errors.js';
import { generateAuthToken, sendVerificationEmail } from '../../lib/mailer.js';
import { validateCreateVolunteerInput, validateVolunteerId } from './volunteers.validation.js';
import { createVolunteersWriteRepository } from './volunteers.write.repo.js';
import { createVolunteersReadRepository } from './volunteers.read.repo.js';
import { createNotificationsService } from '../notifications/notifications.service.js';

const VERIFY_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

export type PasswordHasher = (plainPassword: string) => Promise<string>;

function parseIsoDateToUtc(dateStr: string | null | undefined): Date | null {
  if (!dateStr) return null;
  return new Date(`${dateStr}T00:00:00.000Z`);
}

export function createVolunteersMutationService(
  prisma: PrismaClient,
  hashPassword: PasswordHasher,
) {
  const repo = createVolunteersWriteRepository(prisma);
  const readRepo = createVolunteersReadRepository(prisma);

  return {
    async createVolunteer(coordinatorId: number, rawInput: unknown) {
      const input = validateCreateVolunteerInput(rawInput);

      const existingUser = await repo.findUserByEmail(input.email);
      if (existingUser) {
        if (existingUser.role === 'VOLUNTEER') {
          throw conflict(
            'A volunteer with this email already exists. Use Add Existing Volunteer instead.',
            'VOLUNTEER_EMAIL_EXISTS',
          );
        }
        throw conflict('Email is already registered in the system.', 'EMAIL_ALREADY_EXISTS');
      }

      const skillIds = input.skillIds ?? [];
      if (skillIds.length > 0) {
        const validCount = await repo.countExistingSkills(skillIds);
        if (validCount !== skillIds.length) {
          throw badUserInput('One or more selected skills do not exist.');
        }
      }

      const randomPassword = crypto.randomBytes(24).toString('base64url');
      const passwordHash = await hashPassword(randomPassword);
      const { rawToken, hashedToken } = generateAuthToken();

      const created = await repo.createVolunteerWithRelationship({
        fullName: input.fullName,
        email: input.email,
        passwordHash,
        phone: input.phone ?? null,
        dateOfBirth: parseIsoDateToUtc(input.dateOfBirth),
        gender: input.gender ?? null,
        location: input.location ?? null,
        skillIds,
        emailVerifyTokenHash: hashedToken,
        emailVerifyExpiresAt: new Date(Date.now() + VERIFY_TOKEN_TTL_MS),
        coordinatorId,
      });

      try {
        if (typeof prisma.event?.findFirst === 'function') {
          const event = await prisma.event.findFirst({
            where: { coordinatorId },
            orderBy: { startDate: 'desc' },
            select: { id: true, coordinatorId: true },
          });
          if (event) {
            await createNotificationsService(prisma).createCoordinatorNotification({
              eventId: event.id,
              coordinatorId: event.coordinatorId,
              recipientIds: [event.coordinatorId],
              subject: `Volunteer profile review #${created.id}`,
              message: `Volunteer #${created.id} (${created.fullName}) was created and needs profile review.`,
              type: null,
              dedupeWindowMinutes: 60,
            });
          }
        }
      } catch (error) {
        console.warn('[notifications] failed to notify coordinator on volunteer review:', error);
      }

      try {
        await sendVerificationEmail(created.email, rawToken, created.fullName);
        return {
          success: true,
          message: 'Volunteer account created and verification email sent.',
          volunteerId: created.id,
          stillInMyVolunteers: true,
          emailSent: true,
        };
      } catch {
        return {
          success: true,
          message: 'Volunteer account created, but failed to send verification email.',
          volunteerId: created.id,
          stillInMyVolunteers: true,
          emailSent: false,
        };
      }
    },

    async addExistingVolunteer(coordinatorId: number, rawVolunteerId: unknown) {
      const volunteerId = validateVolunteerId(rawVolunteerId);
      const target = await repo.findTargetUser(volunteerId);

      if (!target) {
        throw notFound('Volunteer not found.');
      }
      if (target.role !== 'VOLUNTEER') {
        throw badUserInput('Selected user is not a volunteer.');
      }
      if (target.status !== 'ACTIVE') {
        throw badUserInput('Only ACTIVE volunteers can be added.');
      }

      if (await readRepo.isInMyVolunteers(coordinatorId, volunteerId)) {
        throw conflict('Volunteer is already in your managed list.', 'RELATIONSHIP_EXISTS');
      }

      await repo.addDirectRelationship(coordinatorId, volunteerId);

      return {
        success: true,
        message: 'Volunteer added to your managed list.',
        volunteerId,
        stillInMyVolunteers: true,
        emailSent: null,
      };
    },

    async removeVolunteer(coordinatorId: number, rawVolunteerId: unknown) {
      const volunteerId = validateVolunteerId(rawVolunteerId);
      const target = await repo.findTargetUser(volunteerId);

      if (!target || target.role !== 'VOLUNTEER') {
        throw notFound('Volunteer not found.');
      }

      if (await readRepo.hasScheduleRelationship(coordinatorId, volunteerId)) {
        throw badUserInput('Cannot remove a volunteer with existing valid schedule assignments.');
      }

      const { stillInMyVolunteers } = await repo.removeDirectRelationship(
        coordinatorId,
        volunteerId,
      );

      return {
        success: true,
        message: 'Volunteer removed from your direct management list.',
        volunteerId,
        stillInMyVolunteers,
        emailSent: null,
      };
    },
  };
}
