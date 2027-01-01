import type { PrismaClient, UserRole } from '@prisma/client';
import { badUserInput, forbidden, notFound, unauthenticated } from '../../lib/errors.js';
import { shiftStartInstant } from '../shifts/shifts.time.js';
import { planSchedules } from './planSchedules.js';
import { createSchedulePlanningRepository } from './schedule-planning.repository.js';

interface PlanningActor {
  userId: number;
  role: UserRole;
}

export function createSchedulePlanningService(
  prisma: PrismaClient,
  now: () => Date = () => new Date(),
) {
  const repository = createSchedulePlanningRepository(prisma);

  return {
    async plan(eventId: number, actor: PlanningActor | null) {
      if (!actor) throw unauthenticated();
      if (actor.role !== 'COORDINATOR') throw forbidden('Coordinator role required.');
      if (!Number.isInteger(eventId) || eventId <= 0) throw badUserInput('Invalid event ID.');

      const event = await repository.findEvent(eventId);
      if (!event) throw notFound('Event not found.');
      if (event.coordinatorId !== actor.userId) {
        throw forbidden('Only the event coordinator can plan this event.');
      }
      if (event.status !== 'UPCOMING' && event.status !== 'IN_PROGRESS') {
        throw badUserInput('Planning is only available for upcoming or in-progress events.');
      }

      const currentTime = now();
      const shifts = (await repository.findShifts(eventId)).filter(
        (shift) => shiftStartInstant(shift) > currentTime,
      );
      const pool = await repository.findPlanningPool(shifts, currentTime);
      return planSchedules(shifts, pool.assigned, pool.candidates);
    },
  };
}
