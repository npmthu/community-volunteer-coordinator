import type { PrismaClient } from '@prisma/client';
import { forbidden, notFound } from '../../lib/errors.js';

export async function requireAttendanceOwner(
  prisma: PrismaClient,
  shiftId: number,
  coordinatorId: number,
): Promise<void> {
  const shift = await prisma.shift.findUnique({
    where: { id: shiftId },
    select: {
      event: {
        select: { coordinatorId: true },
      },
    },
  });

  if (!shift) {
    throw notFound('Shift not found.');
  }

  if (shift.event.coordinatorId !== coordinatorId) {
    throw forbidden('You can only manage attendance for your own events.');
  }
}
