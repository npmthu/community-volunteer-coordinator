import type { Resolvers } from '../../generated/resolver-types.js';
import { createSchedulePlanningService } from '../../modules/schedule-planning/schedule-planning.service.js';

export const schedulePlanningResolver: Pick<Resolvers, 'Query'> = {
  Query: {
    planEventSchedule: (_parent, { eventId }, context) =>
      createSchedulePlanningService(context.prisma).plan(eventId, context.currentUser),
  },
};
