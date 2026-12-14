import type { Resolvers } from '../../generated/resolver-types.js';
import { forbidden, unauthenticated } from '../../lib/errors.js';
import { createEventsService } from '../../modules/events/events.service.js';

function requireCoordinator(currentUser: { userId: number; role: string } | null | undefined) {
  if (!currentUser) {
    throw unauthenticated('Authentication required.');
  }
  if (currentUser.role !== 'COORDINATOR') {
    throw forbidden('Forbidden: Coordinator role required.');
  }
  return currentUser;
}

export const eventsResolver: Pick<Resolvers, 'Query' | 'Mutation'> = {
  Query: {
    events: (_parent, args, context) =>
      createEventsService(context.prisma).list(
        {
          status: args.status,
          categoryId: args.categoryId,
          location: args.location,
        },
        context.currentUser,
      ) as never,

    event: (_parent, args, context) =>
      createEventsService(context.prisma).getById(args.id, context.currentUser) as never,

    eventCategories: (_parent, _args, context) =>
      createEventsService(context.prisma).listCategories(),
  },

  Mutation: {
    createEvent: (_parent, args, context) => {
      const user = requireCoordinator(context.currentUser);
      return createEventsService(context.prisma).create(args.input, user) as never;
    },

    updateEvent: (_parent, args, context) => {
      const user = requireCoordinator(context.currentUser);
      return createEventsService(context.prisma).update(args.id, args.input, user) as never;
    },

    deleteEvent: (_parent, args, context) => {
      const user = requireCoordinator(context.currentUser);
      return createEventsService(context.prisma).delete(args.id, user);
    },
  },
};
