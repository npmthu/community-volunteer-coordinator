import type { GraphQLContext } from '../context.js';
import { UserProfileGender, UserProfileStatus } from '../../generated/resolver-types.js';
import { UserProfileRepository } from '../../modules/userprofile/userprofile.repository.js';
import { UserProfileService } from '../../modules/userprofile/userprofile.service.js';
import type { UpdateUserProfileInput } from '../../modules/userprofile/userprofile.validation.js';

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
      return mapUserProfile(
        await service.updateUserProfile(ctx.currentUser, args.userId, args.input),
      );
    },
    deactivateUserProfile: async (
      _: unknown,
      args: { userId?: number | null },
      ctx: GraphQLContext,
    ) => {
      const service = new UserProfileService(new UserProfileRepository(ctx.prisma));
      return mapUserProfile(await service.deactivateUserProfile(ctx.currentUser, args.userId));
    },
  },
  UserProfile: {
    skills: (parent: { skills: Array<{ id: number; name: string }> }) => parent.skills,
  },
};
