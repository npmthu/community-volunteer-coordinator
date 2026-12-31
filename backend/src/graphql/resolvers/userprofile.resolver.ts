import type { GraphQLContext } from '../context.js';
import { UserProfileGender, UserProfileStatus } from '../../generated/resolver-types.js';
import { UserProfileRepository } from '../../modules/userprofile/userprofile.repository.js';
import { UserProfileService } from '../../modules/userprofile/userprofile.service.js';
import type { UpdateUserProfileInput } from '../../modules/userprofile/userprofile.validation.js';
import { createNotificationsService } from '../../modules/notifications/notifications.service.js';

function mapGender(gender: unknown): UserProfileGender | null {
  switch (gender) {
    case 'FEMALE':
      return UserProfileGender.Female;
    case 'MALE':
      return UserProfileGender.Male;
    case 'OTHER':
      return UserProfileGender.Other;
    default:
      return null;
  }
}

function mapStatus(status: unknown): UserProfileStatus {
  switch (status) {
    case 'INACTIVE':
      return UserProfileStatus.Inactive;
    case 'ACTIVE':
    default:
      return UserProfileStatus.Active;
  }
}

function formatDateOnly(value: Date | string | null | undefined): string | null {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return value ?? null;
}

function mapUserProfile<
  T extends {
    status?: unknown;
    dateOfBirth?: Date | string | null;
    joinedDate?: Date | string | null;
    gender?: unknown;
    volunteerSkills?: Array<{ skill: { id: number; skillName: string } }>;
  },
>(user: T) {
  return {
    ...user,
    status: mapStatus(user.status),
    dateOfBirth: formatDateOnly(user.dateOfBirth),
    joinedDate: formatDateOnly(user.joinedDate) ?? '',
    gender: mapGender(user.gender),
    skills: (user.volunteerSkills ?? []).map(({ skill }) => ({
      id: skill.id,
      name: skill.skillName,
    })),
  };
}

async function notifyCoordinatorsOnProfileChange(
  prisma: GraphQLContext['prisma'],
  volunteer: { id: number; fullName: string; role?: unknown },
  reason: 'updated' | 'deactivated',
) {
  if (volunteer.role !== 'VOLUNTEER') return;

  try {
    const assignments = await prisma.event.findMany({
      where: {
        shifts: {
          some: {
            schedules: {
              some: {
                volunteerId: volunteer.id,
                isAssigned: true,
              },
            },
          },
        },
      },
      select: { id: true, coordinatorId: true },
      orderBy: { startDate: 'desc' },
    });

    const seenCoordinators = new Set<number>();
    const notificationsService = createNotificationsService(prisma);

    for (const event of assignments) {
      if (seenCoordinators.has(event.coordinatorId)) continue;
      seenCoordinators.add(event.coordinatorId);

      await notificationsService.createCoordinatorNotification({
        eventId: event.id,
        coordinatorId: event.coordinatorId,
        recipientIds: [event.coordinatorId],
        subject:
          reason === 'deactivated'
            ? `Volunteer deactivated: ${volunteer.fullName}`
            : `Volunteer profile updated: ${volunteer.fullName}`,
        message:
          reason === 'deactivated'
            ? `Volunteer #${volunteer.id} (${volunteer.fullName}) deactivated their account. Please review assigned shifts.`
            : `Volunteer #${volunteer.id} (${volunteer.fullName}) updated their profile or skills and may need review.`,
        type: null,
        dedupeWindowMinutes: 60,
      });
    }
  } catch (error) {
    console.warn('[notifications] failed to notify coordinator on profile change:', error);
  }
}

export const userProfileResolvers = {
  Query: {
    meProfile: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      const service = new UserProfileService(new UserProfileRepository(ctx.prisma));
      return mapUserProfile(await service.getMyProfile(ctx.currentUser));
    },
    userProfile: async (_: unknown, args: { userId: number }, ctx: GraphQLContext) => {
      const service = new UserProfileService(new UserProfileRepository(ctx.prisma));
      return mapUserProfile(await service.getUserProfile(ctx.currentUser, args.userId));
    },
  },
  Mutation: {
    updateUserProfile: async (
      _: unknown,
      args: { userId?: number | null; input: UpdateUserProfileInput },
      ctx: GraphQLContext,
    ) => {
      const service = new UserProfileService(new UserProfileRepository(ctx.prisma));
      const updated = await service.updateUserProfile(ctx.currentUser, args.userId, args.input);
      await notifyCoordinatorsOnProfileChange(ctx.prisma, updated, 'updated');
      return mapUserProfile(updated);
    },
    deactivateUserProfile: async (
      _: unknown,
      args: { userId?: number | null },
      ctx: GraphQLContext,
    ) => {
      const service = new UserProfileService(new UserProfileRepository(ctx.prisma));
      const deactivated = await service.deactivateUserProfile(ctx.currentUser, args.userId);
      await notifyCoordinatorsOnProfileChange(ctx.prisma, deactivated, 'deactivated');
      return mapUserProfile(deactivated);
    },
  },
  UserProfile: {
    skills: (parent: { skills: Array<{ id: number; name: string }> }) => parent.skills,
  },
};
