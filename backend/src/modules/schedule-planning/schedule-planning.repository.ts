import type { PrismaClient } from '@prisma/client';
import { fromDbDate, fromDbTime, toDbDate, toDbTime } from '../shifts/shifts.time.js';
import type { PlanShift, PlanVolunteer, WaitlistCandidate } from './planning.types.js';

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

    async findPlanningPool(shifts: PlanShift[], now: Date) {
      const assigned: PlanVolunteer[] = [];
      const candidates: WaitlistCandidate[] = [];
      if (!shifts.length) return { assigned, candidates };
      const shiftIds = shifts.map((shift) => shift.id);
      const dates = [...new Set(shifts.map((shift) => fromDbDate(shift.shiftDate)))].map(toDbDate);
      const waiting = { shiftId: { in: shiftIds }, isAssigned: false, waitlistedAt: { not: null } };
      // An early QR check-in must not count as experience for the shift about to start.
      const localTime = new Date(now.getTime() + 7 * 60 * 60 * 1000);
      const today = toDbDate(fromDbDate(localTime));
      const time = toDbTime(fromDbTime(localTime));
      const users = await prisma.user.findMany({
        where: {
          OR: [
            { schedules: { some: { shiftId: { in: shiftIds }, isAssigned: true } } },
            { role: 'VOLUNTEER', status: 'ACTIVE', schedules: { some: waiting } },
          ],
        },
        select: {
          id: true,
          fullName: true,
          status: true,
          role: true,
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
              OR: [{ isAssigned: true, shift: { shiftDate: { in: dates } } }, waiting],
            },
            select: { isAssigned: true, waitlistedAt: true, shift: { select: shiftTime } },
          },
        },
      });
      for (const user of users) {
        const volunteer: PlanVolunteer = {
          id: user.id,
          fullName: user.fullName,
          active: user.status === 'ACTIVE',
          skillIds: user.volunteerSkills.map((skill) => skill.skillId),
          attendedCount: user._count.schedules,
          assignments: user.schedules.filter((row) => row.isAssigned).map((row) => row.shift),
        };
        if (volunteer.assignments.length) assigned.push(volunteer);
        if (!volunteer.active || user.role !== 'VOLUNTEER') continue;
        for (const row of user.schedules) {
          if (!row.isAssigned && row.waitlistedAt) {
            candidates.push({
              ...volunteer,
              shiftId: row.shift.id,
              waitlistedAt: row.waitlistedAt,
            });
          }
        }
      }
      return { assigned, candidates };
    },
  };
}
