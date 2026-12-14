import type { Resolvers } from '../../generated/resolver-types.js';
import { forbidden, unauthenticated } from '../../lib/errors.js';
import { createEventsService } from '../../modules/events/events.service.js';
import { createVolunteersService } from '../../modules/volunteers/volunteers.service.js';

function requireCoordinator(currentUser: { userId: number; role: string } | null | undefined) {
  if (!currentUser) throw unauthenticated();
  if (currentUser.role !== 'COORDINATOR') throw forbidden('Coordinator role required.');
  return currentUser;
}

export const directoryResolver: Pick<Resolvers, 'Query'> = {
  Query: {
    searchEvents: (_parent, args, context) => {
      const actor = requireCoordinator(context.currentUser);
      return createEventsService(context.prisma).search(args, actor);
    },
    volunteers: (_parent, args, context) => {
      requireCoordinator(context.currentUser);
      return createVolunteersService(context.prisma).list(args);
    },
  },
};
