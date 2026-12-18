import type { Resolvers } from '../../generated/resolver-types.js';
import { forbidden, unauthenticated } from '../../lib/errors.js';
import {
  createSchedulePlanningService,
  type PlanningActor,
} from '../../modules/schedule-planning/schedule-planning.service.js';

function requireCoordinator(
  currentUser: { userId: number; role: string } | null | undefined,
): PlanningActor {
  if (!currentUser) throw unauthenticated();
  if (currentUser.role !== 'COORDINATOR') throw forbidden('Coordinator role required.');
  return currentUser as PlanningActor;
}

export const schedulePlanningResolver: Pick<Resolvers, 'Query' | 'Mutation'> = {
  Query: {
    planEventSchedule: (_parent, args, context) =>
      createSchedulePlanningService(context.prisma).plan(
        args.eventId,
        requireCoordinator(context.currentUser),
      ) as never,
  },
  Mutation: {
    applySchedulePlan: (_parent, args, context) =>
      createSchedulePlanningService(context.prisma).apply(
        args.eventId,
        args.decisions.map((decision) => ({
          volunteerId: decision.volunteerId,
          shiftId: decision.shiftId,
          from: decision.from,
          to: decision.to,
        })),
        requireCoordinator(context.currentUser),
      ) as never,
  },
};
