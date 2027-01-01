import type { PrismaClient } from '@prisma/client';
import { fromDbDate, fromDbTime, toDbDate, toDbTime } from '../shifts/shifts.time.js';
import type { PlanShift, PlanVolunteer } from './planning.types.js';

const shiftTime = { id: true, shiftDate: true, startTime: true, endTime: true } as const;

export function createSchedulePlanningRepository(prisma: PrismaClient) {
  return {
    findEvent(eventId: number) {
      return prisma.event.findUnique({
        where: { id: eventId },
        select: { coordinatorId: true, status: true },
      });
    },

    async findShifts(eventId: number): Promise<PlanShift[]> {
      const rows = await prisma.shift.findMany({
        where: { eventId },
        select: {
          ...shiftTime,
          shiftName: true,
          quota: true,
          expRequired: true,
          shiftSkills: { select: { skill: { select: { id: true, skillName: true } } } },
        },
      });
      return rows.map(({ shiftSkills, ...shift }) => ({
        ...shift,
        requiredSkills: shiftSkills.map(({ skill }) => ({ id: skill.id, name: skill.skillName })),
      }));
    },

    async findAssignedVolunteers(shifts: PlanShift[], now: Date): Promise<PlanVolunteer[]> {
      if (!shifts.length) return [];
      const shiftIds = shifts.map((shift) => shift.id);
      const dates = [...new Set(shifts.map((shift) => fromDbDate(shift.shiftDate)))].map(toDbDate);
      // An early QR check-in must not count as experience for the shift about to start.
      const localTime = new Date(now.getTime() + 7 * 60 * 60 * 1000);
      const today = toDbDate(fromDbDate(localTime));
      const time = toDbTime(fromDbTime(localTime));
      const users = await prisma.user.findMany({
        where: { schedules: { some: { shiftId: { in: shiftIds }, isAssigned: true } } },
        select: {
          id: true,
          fullName: true,
          status: true,
          volunteerSkills: { select: { skillId: true } },
          _count: {
            select: {
              schedules: {
                where: {
                  isAssigned: true,
                  attendance: { status: 'PRESENT' },
                  shift: {
                    OR: [
                      { shiftDate: { lt: today } },
                      { shiftDate: today, endTime: { lte: time } },
                    ],
                  },
                },
              },
            },
          },
          // Include active assignments from other events on the same days, as signup does.
          schedules: {
            where: {
              isAssigned: true,
              shift: { shiftDate: { in: dates } },
            },
            select: { shift: { select: shiftTime } },
          },
        },
      });
      return users.map((user) => ({
        id: user.id,
        fullName: user.fullName,
        active: user.status === 'ACTIVE',
        skillIds: user.volunteerSkills.map((skill) => skill.skillId),
        attendedCount: user._count.schedules,
        assignments: user.schedules.map((schedule) => schedule.shift),
      }));
    },
  };
}
