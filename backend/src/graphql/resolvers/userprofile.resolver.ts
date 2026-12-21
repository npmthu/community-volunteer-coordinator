import type { GraphQLContext } from '../context.js';
import { UserProfileRepository } from '../../modules/userprofile/userprofile.repository.js';
import { UserProfileService } from '../../modules/userprofile/userprofile.service.js';
import type { UpdateUserProfileInput } from '../../modules/userprofile/userprofile.validation.js';

export const userProfileResolvers = {
  Query: {
    meProfile: (_: unknown, __: unknown, ctx: GraphQLContext) => {
      const service = new UserProfileService(new UserProfileRepository(ctx.prisma));
      return service.getMyProfile(ctx.currentUser);
    },
    userProfile: (_: unknown, args: { userId: number }, ctx: GraphQLContext) => {
      const service = new UserProfileService(new UserProfileRepository(ctx.prisma));
      return service.getUserProfile(ctx.currentUser, args.userId);
    },
  },
  Mutation: {
    updateUserProfile: (
      _: unknown,
      args: { userId?: number | null; input: UpdateUserProfileInput },
      ctx: GraphQLContext,
    ) => {
      const service = new UserProfileService(new UserProfileRepository(ctx.prisma));
      return service.updateUserProfile(ctx.currentUser, args.userId, args.input);
    },
    deactivateUserProfile: (_: unknown, args: { userId?: number | null }, ctx: GraphQLContext) => {
      const service = new UserProfileService(new UserProfileRepository(ctx.prisma));
      return service.deactivateUserProfile(ctx.currentUser, args.userId);
    },
  },
  UserProfile: {
    skills: (parent: { volunteerSkills?: Array<{ skill: { id: number; skillName: string } }> }) =>
      (parent.volunteerSkills ?? []).map((item) => ({
        id: item.skill.id,
        name: item.skill.skillName,
      })),
  },
};
