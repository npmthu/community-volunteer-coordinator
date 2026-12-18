import type { DashboardOperationsShiftRecord } from './dashboard.types.js';

import type { DashboardRankingRecord } from './dashboard.types.js';

import { ScheduleStatus, type PrismaClient } from '@prisma/client';

import type {
  DashboardDateRange,
  DashboardUpcomingEventRecord,
  DashboardSkillItem,
  DashboardVolunteerTrendRecord,
} from './dashboard.types.js';

export function createDashboardRepository(prisma: PrismaClient) {
  return {
    // OVERVIEW SUMMARY

    countEvents(coordinatorId: number, range: DashboardDateRange) {
      return prisma.event.count({
        where: {
          coordinatorId,
          startDate: {
            gte: range.startDate,
            lt: range.endExclusive,
          },
        },
      });
    },

    countActiveVolunteers() {
      return prisma.user.count({
        where: {
          role: 'VOLUNTEER',
          status: 'ACTIVE',
        },
      });
    },

    countShifts(coordinatorId: number, range: DashboardDateRange) {
      return prisma.shift.count({
        where: {
          shiftDate: {
            gte: range.startDate,
            lt: range.endExclusive,
          },
          event: {
            coordinatorId,
            status: {
              not: 'CANCELLED',
            },
          },
        },
      });
    },

    async getAttendanceCounts(coordinatorId: number, range: DashboardDateRange) {
      const records = await prisma.attendance.groupBy({
        by: ['status'],
        where: {
          schedule: {
            status: ScheduleStatus.CONFIRMED,
            volunteer: {
              role: 'VOLUNTEER',
            },
            shift: {
              shiftDate: {
                gte: range.startDate,
                lt: range.endExclusive,
              },
              event: {
                coordinatorId,
                status: {
                  not: 'CANCELLED',
                },
              },
            },
          },
        },
        _count: {
          _all: true,
        },
      });

      return {
        present: records.find((record) => record.status === 'PRESENT')?._count._all ?? 0,

        absent: records.find((record) => record.status === 'ABSENT')?._count._all ?? 0,

        pending: records.find((record) => record.status === 'PENDING')?._count._all ?? 0,
      };
    },

    // VOLUNTEER SUMMARY

    async countAssignedVolunteers(
      coordinatorId: number,
      range: DashboardDateRange,
    ): Promise<number> {
      const records = await prisma.schedule.groupBy({
        by: ['volunteerId'],
        where: {
          status: ScheduleStatus.CONFIRMED,
          volunteer: {
            role: 'VOLUNTEER',
          },
          shift: {
            shiftDate: {
              gte: range.startDate,
              lt: range.endExclusive,
            },
            event: {
              coordinatorId,
              status: {
                not: 'CANCELLED',
              },
            },
          },
        },
      });

      return records.length;
    },

    async countAttendedVolunteers(
      coordinatorId: number,
      range: DashboardDateRange,
    ): Promise<number> {
      const records = await prisma.attendance.groupBy({
        by: ['volunteerId'],
        where: {
          status: 'PRESENT',
          schedule: {
            status: ScheduleStatus.CONFIRMED,
            volunteer: {
              role: 'VOLUNTEER',
            },
            shift: {
              shiftDate: {
                gte: range.startDate,
                lt: range.endExclusive,
              },
              event: {
                coordinatorId,
                status: {
                  not: 'CANCELLED',
                },
              },
            },
          },
        },
      });

      return records.length;
    },

    // VOLUNTEER DYNAMIC TRENDS

    async getAssignedVolunteerTrendData(
      coordinatorId: number,
      range: DashboardDateRange,
    ): Promise<DashboardVolunteerTrendRecord[]> {
      const records = await prisma.schedule.findMany({
        where: {
          status: ScheduleStatus.CONFIRMED,
          volunteer: {
            role: 'VOLUNTEER',
          },
          shift: {
            shiftDate: {
              gte: range.startDate,
              lt: range.endExclusive,
            },
            event: {
              coordinatorId,
              status: {
                not: 'CANCELLED',
              },
            },
          },
        },
        select: {
          volunteerId: true,
          shift: {
            select: {
              shiftDate: true,
            },
          },
        },
      });

      return records.map((record) => ({
        volunteerId: record.volunteerId,
        shiftDate: record.shift.shiftDate,
      }));
    },

    async getAttendedVolunteerTrendData(
      coordinatorId: number,
      range: DashboardDateRange,
    ): Promise<DashboardVolunteerTrendRecord[]> {
      const records = await prisma.attendance.findMany({
        where: {
          status: 'PRESENT',
          schedule: {
            status: ScheduleStatus.CONFIRMED,
            volunteer: {
              role: 'VOLUNTEER',
            },
            shift: {
              shiftDate: {
                gte: range.startDate,
                lt: range.endExclusive,
              },
              event: {
                coordinatorId,
                status: {
                  not: 'CANCELLED',
                },
              },
            },
          },
        },
        select: {
          volunteerId: true,
          schedule: {
            select: {
              shift: {
                select: {
                  shiftDate: true,
                },
              },
            },
          },
        },
      });

      return records.map((record) => ({
        volunteerId: record.volunteerId,
        shiftDate: record.schedule.shift.shiftDate,
      }));
    },

    // VOLUNTEER AVAILABILITY & SKILLS

    getVolunteerAvailability() {
      return prisma.user.groupBy({
        by: ['isAvailable'],
        where: {
          role: 'VOLUNTEER',
          status: 'ACTIVE',
        },
        _count: {
          _all: true,
        },
      });
    },

    async getVolunteerSkillsDistribution(): Promise<DashboardSkillItem[]> {
      const skills = await prisma.skill.findMany({
        select: {
          id: true,
          skillName: true,
          _count: {
            select: {
              volunteerSkills: {
                where: {
                  volunteer: {
                    role: 'VOLUNTEER',
                    status: 'ACTIVE',
                  },
                },
              },
            },
          },
        },
      });

      return skills.map((skill) => ({
        skillId: skill.id,
        skillName: skill.skillName,
        count: skill._count.volunteerSkills,
      }));
    },

    // VOLUNTEER PARTICIPATION RANKING

    async getVolunteerRankingData(
      coordinatorId: number,
      range: DashboardDateRange,
    ): Promise<DashboardRankingRecord[]> {
      const records = await prisma.schedule.findMany({
        where: {
          status: ScheduleStatus.CONFIRMED,
          volunteer: {
            role: 'VOLUNTEER',
            status: 'ACTIVE',
          },
          shift: {
            shiftDate: {
              gte: range.startDate,
              lt: range.endExclusive,
            },
            event: {
              coordinatorId,
              status: {
                not: 'CANCELLED',
              },
            },
          },
        },
        select: {
          volunteerId: true,
          shiftId: true,
          volunteer: {
            select: {
              fullName: true,
            },
          },
          shift: {
            select: {
              eventId: true,
            },
          },
          attendance: {
            select: {
              status: true,
            },
          },
        },
      });

      return records.map((record) => ({
        volunteerId: record.volunteerId,
        fullName: record.volunteer.fullName,
        shiftId: record.shiftId,
        eventId: record.shift.eventId,
        attendanceStatus: record.attendance?.status ?? null,
      }));
    },

    // OPERATIONS DASHBOARD

    async getOperationsShiftData(
      coordinatorId: number,
      range: DashboardDateRange,
    ): Promise<DashboardOperationsShiftRecord[]> {
      const shifts = await prisma.shift.findMany({
        where: {
          shiftDate: {
            gte: range.startDate,
            lt: range.endExclusive,
          },
          event: {
            coordinatorId,
            status: {
              not: 'CANCELLED',
            },
          },
        },

        select: {
          id: true,
          eventId: true,
          shiftName: true,
          shiftDate: true,
          startTime: true,
          endTime: true,
          quota: true,

          event: {
            select: {
              title: true,
              status: true,
              startDate: true,
            },
          },

          _count: {
            select: {
              schedules: {
                where: {
                  status: ScheduleStatus.CONFIRMED,
                  volunteer: {
                    role: 'VOLUNTEER',
                  },
                },
              },
            },
          },
        },
      });

      return shifts.map((shift) => ({
        shiftId: shift.id,
        eventId: shift.eventId,
        shiftName: shift.shiftName,
        eventTitle: shift.event.title,
        eventStatus: shift.event.status,
        eventStartDate: shift.event.startDate,
        shiftDate: shift.shiftDate,
        startTime: shift.startTime,
        endTime: shift.endTime,
        quota: shift.quota,
        assignedCount: shift._count.schedules,
      }));
    },

    // DYNAMIC AREA CHART

    getEventTrendData(coordinatorId: number, range: DashboardDateRange) {
      return prisma.event.findMany({
        where: {
          coordinatorId,
          startDate: {
            gte: range.startDate,
            lt: range.endExclusive,
          },
        },
        select: {
          startDate: true,
        },
        orderBy: {
          startDate: 'asc',
        },
      });
    },

    getVolunteerTrendData(range: DashboardDateRange) {
      return prisma.user.findMany({
        where: {
          role: 'VOLUNTEER',
          joinedDate: {
            gte: range.startDate,
            lt: range.endExclusive,
          },
        },
        select: {
          joinedDate: true,
        },
        orderBy: {
          joinedDate: 'asc',
        },
      });
    },

    getShiftTrendData(coordinatorId: number, range: DashboardDateRange) {
      return prisma.shift.findMany({
        where: {
          shiftDate: {
            gte: range.startDate,
            lt: range.endExclusive,
          },
          event: {
            coordinatorId,
            status: {
              not: 'CANCELLED',
            },
          },
        },
        select: {
          shiftDate: true,
        },
        orderBy: {
          shiftDate: 'asc',
        },
      });
    },

    async getAttendanceTrendData(coordinatorId: number, range: DashboardDateRange) {
      const records = await prisma.attendance.findMany({
        where: {
          schedule: {
            status: ScheduleStatus.CONFIRMED,
            volunteer: {
              role: 'VOLUNTEER',
            },
            shift: {
              shiftDate: {
                gte: range.startDate,
                lt: range.endExclusive,
              },
              event: {
                coordinatorId,
                status: {
                  not: 'CANCELLED',
                },
              },
            },
          },
        },
        select: {
          status: true,
          schedule: {
            select: {
              shift: {
                select: {
                  shiftDate: true,
                },
              },
            },
          },
        },
      });

      return records.map((record) => ({
        shiftDate: record.schedule.shift.shiftDate,
        status: record.status,
      }));
    },

    // EVENT ANALYTICS

    async getEventStatusDistribution(coordinatorId: number, range: DashboardDateRange) {
      const records = await prisma.event.groupBy({
        by: ['status'],
        where: {
          coordinatorId,
          startDate: {
            gte: range.startDate,
            lt: range.endExclusive,
          },
        },
        _count: {
          _all: true,
        },
      });

      return records.map((record) => ({
        status: record.status,
        count: record._count._all,
      }));
    },

    async getEventCategoryDistribution(coordinatorId: number, range: DashboardDateRange) {
      const records = await prisma.event.groupBy({
        by: ['categoryId'],
        where: {
          coordinatorId,
          startDate: {
            gte: range.startDate,
            lt: range.endExclusive,
          },
        },
        _count: {
          _all: true,
        },
      });

      if (records.length === 0) {
        return [];
      }

      const categories = await prisma.eventCategory.findMany({
        where: {
          id: {
            in: records.map((record) => record.categoryId),
          },
        },
        select: {
          id: true,
          categoryName: true,
        },
      });

      const categoryMap = new Map(
        categories.map((category) => [category.id, category.categoryName]),
      );

      return records.map((record) => {
        const categoryName = categoryMap.get(record.categoryId);

        if (categoryName === undefined) {
          throw new Error(`Event category ${record.categoryId} not found.`);
        }

        return {
          categoryId: record.categoryId,
          categoryName,
          count: record._count._all,
        };
      });
    },

    // UPCOMING EVENTS

    async getUpcomingEvents(
      coordinatorId: number,
      today: Date,
      limit: number,
    ): Promise<DashboardUpcomingEventRecord[]> {
      const events = await prisma.event.findMany({
        where: {
          coordinatorId,
          status: 'UPCOMING',
          startDate: {
            gte: today,
          },
        },

        orderBy: [
          {
            startDate: 'asc',
          },
          {
            id: 'asc',
          },
        ],

        take: limit,

        select: {
          id: true,
          title: true,
          location: true,
          address: true,
          startDate: true,
          endDate: true,
          status: true,

          category: {
            select: {
              categoryName: true,
            },
          },

          shifts: {
            select: {
              quota: true,

              _count: {
                select: {
                  schedules: {
                    where: {
                      status: ScheduleStatus.CONFIRMED,
                      volunteer: {
                        role: 'VOLUNTEER',
                      },
                    },
                  },
                },
              },
            },
          },
        },
      });

      return events.map((event) => {
        const totalShifts = event.shifts.length;

        const totalQuota = event.shifts.reduce((total, shift) => total + shift.quota, 0);

        const assignedCount = event.shifts.reduce(
          (total, shift) => total + shift._count.schedules,
          0,
        );

        return {
          eventId: event.id,
          title: event.title,
          categoryName: event.category.categoryName,
          location: event.location,
          address: event.address,
          startDate: event.startDate,
          endDate: event.endDate,
          status: event.status,
          totalShifts,
          totalQuota,
          assignedCount,
        };
      });
    },
  };
}
