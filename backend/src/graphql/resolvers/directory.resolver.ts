import type { Resolvers } from '../../generated/resolver-types.js';
import { forbidden, unauthenticated } from '../../lib/errors.js';
import { createEventsService } from '../../modules/events/events.service.js';
import { createVolunteersService } from '../../modules/volunteers/volunteers.service.js';

function requireCoordinator(currentUser: { role: string } | null | undefined) {
  if (!currentUser) throw unauthenticated();
  if (currentUser.role !== 'COORDINATOR') throw forbidden('Coordinator role required.');
}

export const directoryResolver: Pick<Resolvers, 'Query'> = {
  Query: {
    events: (_parent, args, context) => {
      requireCoordinator(context.currentUser);
      return createEventsService(context.prisma).list(args);
    },
    volunteers: (_parent, args, context) => {
      requireCoordinator(context.currentUser);
      return createVolunteersService(context.prisma).list(args);
    },
  },
};
