import bcrypt from 'bcryptjs';
import type { Resolvers } from '../../generated/resolver-types.js';
import { forbidden, unauthenticated } from '../../lib/errors.js';
import { createVolunteersMutationService } from '../../modules/volunteers/volunteers.mutation.service.js';
import { createVolunteersQueryService } from '../../modules/volunteers/volunteers.query.service.js';

const hashPassword = (plainPassword: string) => bcrypt.hash(plainPassword, 10);

function requireCoordinator(currentUser: { userId: number; role: string } | null | undefined) {
  if (!currentUser) throw unauthenticated();
  if (currentUser.role !== 'COORDINATOR') {
    throw forbidden('Coordinator role required.');
  }
  return currentUser;
}

export const volunteersResolver: Pick<Resolvers, 'Query' | 'Mutation'> = {
  Query: {
    myVolunteers: (_parent, args, context) => {
      const actor = requireCoordinator(context.currentUser);
      return createVolunteersQueryService(context.prisma).getMyVolunteers(actor.userId, args.input);
    },
    allVolunteers: (_parent, args, context) => {
      const actor = requireCoordinator(context.currentUser);
      return createVolunteersQueryService(context.prisma).getAllVolunteers(
        actor.userId,
        args.input,
      );
    },
    volunteerProfile: (_parent, args, context) => {
      const actor = requireCoordinator(context.currentUser);
      return createVolunteersQueryService(context.prisma).getVolunteerProfile(
        actor.userId,
        args.volunteerId,
      );
    },
    volunteerFilterOptions: (_parent, _args, context) => {
      requireCoordinator(context.currentUser);
      return createVolunteersQueryService(context.prisma).getFilterOptions();
    },
  },
  Mutation: {
    createVolunteer: (_parent, args, context) => {
      const actor = requireCoordinator(context.currentUser);
      return createVolunteersMutationService(context.prisma, hashPassword).createVolunteer(
        actor.userId,
        args.input,
      );
    },
    addExistingVolunteer: (_parent, args, context) => {
      const actor = requireCoordinator(context.currentUser);
      return createVolunteersMutationService(context.prisma, hashPassword).addExistingVolunteer(
        actor.userId,
        args.volunteerId,
      );
    },
    removeVolunteer: (_parent, args, context) => {
      const actor = requireCoordinator(context.currentUser);
      return createVolunteersMutationService(context.prisma, hashPassword).removeVolunteer(
        actor.userId,
        args.volunteerId,
      );
    },
  },
};
