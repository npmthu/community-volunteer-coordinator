import type {
  DashboardOperationsSummary,
  DashboardAttentionResult,
  DashboardOperationsTrends,
  DashboardHeatmapCell,
} from './dashboard.types.js';

import {
  buildOperationsSummary,
  buildAttentionRequired,
  buildOperationsTrends,
  buildWeeklyActivityHeatmap,
} from './dashboard.operations.js';

import type { DashboardRankingInput, DashboardRankingResult } from './dashboard.types.js';

import { buildVolunteerRanking, paginateVolunteerRanking } from './dashboard.ranking.js';

import type { PrismaClient, EventStatus } from '@prisma/client';

import { badUserInput } from '../../lib/errors.js';

import { createDashboardRepository } from './dashboard.repository.js';

import { normalizeDashboardDateRange, calculateAttendanceRate } from './dashboard.time.js';

import {
  buildCountTrend,
  buildAttendanceRateTrend,
  buildDistinctVolunteerTrend,
} from './dashboard.trend.js';

import type {
  DashboardDateRangeInput,
  DashboardOverviewResult,
  DashboardOverviewTrends,
  DashboardEventAnalytics,
  DashboardUpcomingEvent,
  DashboardVolunteersResult,
  DashboardAvailabilityItem,
  DashboardSkillItem,
  DashboardVolunteerTrends,
} from './dashboard.types.js';

// EVENT STATUS CONSTANTS

const EVENT_STATUSES: readonly EventStatus[] = [
  'DRAFT',
  'UPCOMING',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
];

// UPCOMING EVENTS CONSTANTS

const DEFAULT_UPCOMING_EVENTS_LIMIT = 5;
const MAX_UPCOMING_EVENTS_LIMIT = 20;
const DASHBOARD_TIME_ZONE = 'Asia/Ho_Chi_Minh';

// UPCOMING EVENTS HELPERS

function validateUpcomingEventsLimit(limit: number): void {
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_UPCOMING_EVENTS_LIMIT) {
    throw badUserInput('Upcoming events limit must be an integer between 1 and 20.');
  }
}

function getDashboardToday(now: Date = new Date()): Date {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: DASHBOARD_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const year = parts.find((part) => part.type === 'year')!.value;

  const month = parts.find((part) => part.type === 'month')!.value;

  const day = parts.find((part) => part.type === 'day')!.value;

  return new Date(`${year}-${month}-${day}T00:00:00.000Z`);
}

function formatDashboardDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function calculateStaffingRate(assignedCount: number, totalQuota: number): number | null {
  if (totalQuota === 0) {
    return null;
  }

  return Math.round((assignedCount / totalQuota) * 10000) / 100;
}

// DASHBOARD SERVICE

export function createDashboardService(
  prisma: PrismaClient,
  repository = createDashboardRepository(prisma),
) {
  return {
    // OVERVIEW SUMMARY

    async getOverview(
      coordinatorId: number,
      input: DashboardDateRangeInput,
    ): Promise<DashboardOverviewResult> {
      const range = normalizeDashboardDateRange(input);

      const [totalEvents, totalVolunteers, totalShifts, attendance] = await Promise.all([
        repository.countEvents(coordinatorId, range),

        repository.countActiveVolunteers(),

        repository.countShifts(coordinatorId, range),

        repository.getAttendanceCounts(coordinatorId, range),
      ]);

      const attendanceRate = calculateAttendanceRate(attendance.present, attendance.absent);

      return {
        summary: {
          totalEvents,
          totalVolunteers,
          totalShifts,
          attendanceRate,
        },
      };
    },

    // VOLUNTEER SUMMARY

    async getVolunteers(
      coordinatorId: number,
      input: DashboardDateRangeInput,
    ): Promise<DashboardVolunteersResult> {
      const range = normalizeDashboardDateRange(input);

      const [totalVolunteers, assignedVolunteers, attendedVolunteers] = await Promise.all([
        repository.countActiveVolunteers(),

        repository.countAssignedVolunteers(coordinatorId, range),

        repository.countAttendedVolunteers(coordinatorId, range),
      ]);

      return {
        summary: {
          totalVolunteers,
          assignedVolunteers,
          attendedVolunteers,
        },
      };
    },

    // VOLUNTEER DYNAMIC TRENDS

    async getVolunteerTrends(
      coordinatorId: number,
      input: DashboardDateRangeInput,
    ): Promise<DashboardVolunteerTrends> {
      const range = normalizeDashboardDateRange(input);

      const [newVolunteerRecords, assignedRecords, attendedRecords] = await Promise.all([
        repository.getVolunteerTrendData(range),

        repository.getAssignedVolunteerTrendData(coordinatorId, range),

        repository.getAttendedVolunteerTrendData(coordinatorId, range),
      ]);

      return {
        newVolunteers: buildCountTrend(
          range,
          newVolunteerRecords.map((record) => record.joinedDate),
        ),

        assignedVolunteers: buildDistinctVolunteerTrend(range, assignedRecords),

        attendedVolunteers: buildDistinctVolunteerTrend(range, attendedRecords),
      };
    },

    // VOLUNTEER AVAILABILITY & SKILLS

    async getVolunteerAvailability(): Promise<DashboardAvailabilityItem[]> {
      const records = await repository.getVolunteerAvailability();

      return [
        {
          status: 'AVAILABLE',
          count: records.find((record) => record.isAvailable === true)?._count._all ?? 0,
        },
        {
          status: 'UNAVAILABLE',
          count: records.find((record) => record.isAvailable === false)?._count._all ?? 0,
        },
        {
          status: 'UNKNOWN',
          count: records.find((record) => record.isAvailable === null)?._count._all ?? 0,
        },
      ];
    },

    async getVolunteerSkillsDistribution(): Promise<DashboardSkillItem[]> {
      const records = await repository.getVolunteerSkillsDistribution();

      return [...records].sort((a, b) => {
        if (b.count !== a.count) {
          return b.count - a.count;
        }

        return a.skillName.localeCompare(b.skillName, 'en') || a.skillId - b.skillId;
      });
    },

    // VOLUNTEER PARTICIPATION RANKING

    async getVolunteerRanking(
      coordinatorId: number,
      input: DashboardRankingInput,
    ): Promise<DashboardRankingResult> {
      const range = normalizeDashboardDateRange(input);

      const page = input.page ?? 1;
      const pageSize = input.pageSize ?? 10;
      const search = input.search?.trim() ?? '';

      if (!Number.isInteger(page) || page < 1) {
        throw badUserInput('Page must be a positive integer.');
      }

      if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
        throw badUserInput('Page size must be between 1 and 100.');
      }

      if (search.length > 100) {
        throw badUserInput('Search must not exceed 100 characters.');
      }

      const records = await repository.getVolunteerRankingData(coordinatorId, range);

      const ranked = buildVolunteerRanking(records);

      return paginateVolunteerRanking(ranked, search, page, pageSize);
    },

    createOperationsLoader(
      coordinatorId: number,
      input: DashboardDateRangeInput,
      now: Date = new Date(),
    ) {
      const range = normalizeDashboardDateRange(input);

      const loadShifts = () => repository.getOperationsShiftData(coordinatorId, range);

      let shiftsPromise: ReturnType<typeof loadShifts> | undefined;

      function getShifts() {
        shiftsPromise ??= loadShifts();
        return shiftsPromise;
      }

      return {
        async summary() {
          return buildOperationsSummary(await getShifts(), now);
        },

        async trends() {
          return buildOperationsTrends(range, await getShifts(), now);
        },

        async weeklyActivityHeatmap() {
          return buildWeeklyActivityHeatmap(await getShifts());
        },

        async attentionRequired(limit: number = 5) {
          if (!Number.isInteger(limit) || limit < 1 || limit > 20) {
            throw badUserInput('Attention required limit must be an integer between 1 and 20.');
          }

          return buildAttentionRequired(await getShifts(), limit, now);
        },
      };
    },

    // OPERATIONS DASHBOARD

    async getOperationsSummary(
      coordinatorId: number,
      input: DashboardDateRangeInput,
      now: Date = new Date(),
    ): Promise<DashboardOperationsSummary> {
      const range = normalizeDashboardDateRange(input);

      const shifts = await repository.getOperationsShiftData(coordinatorId, range);

      return buildOperationsSummary(shifts, now);
    },

    async getOperationsTrends(
      coordinatorId: number,
      input: DashboardDateRangeInput,
      now: Date = new Date(),
    ): Promise<DashboardOperationsTrends> {
      const range = normalizeDashboardDateRange(input);

      const shifts = await repository.getOperationsShiftData(coordinatorId, range);

      return buildOperationsTrends(range, shifts, now);
    },

    async getWeeklyActivityHeatmap(
      coordinatorId: number,
      input: DashboardDateRangeInput,
    ): Promise<DashboardHeatmapCell[]> {
      const range = normalizeDashboardDateRange(input);

      const shifts = await repository.getOperationsShiftData(coordinatorId, range);

      return buildWeeklyActivityHeatmap(shifts);
    },

    async getAttentionRequired(
      coordinatorId: number,
      input: DashboardDateRangeInput,
      limit: number = 5,
      now: Date = new Date(),
    ): Promise<DashboardAttentionResult> {
      if (!Number.isInteger(limit) || limit < 1 || limit > 20) {
        throw badUserInput('Attention required limit must be an integer between 1 and 20.');
      }

      const range = normalizeDashboardDateRange(input);

      const shifts = await repository.getOperationsShiftData(coordinatorId, range);

      return buildAttentionRequired(shifts, limit, now);
    },

    // DYNAMIC AREA CHART

    async getOverviewTrends(
      coordinatorId: number,
      input: DashboardDateRangeInput,
    ): Promise<DashboardOverviewTrends> {
      const range = normalizeDashboardDateRange(input);

      const [eventRecords, volunteerRecords, shiftRecords, attendanceRecords] = await Promise.all([
        repository.getEventTrendData(coordinatorId, range),

        repository.getVolunteerTrendData(range),

        repository.getShiftTrendData(coordinatorId, range),

        repository.getAttendanceTrendData(coordinatorId, range),
      ]);

      return {
        events: buildCountTrend(
          range,
          eventRecords.map((record) => record.startDate),
        ),

        volunteers: buildCountTrend(
          range,
          volunteerRecords.map((record) => record.joinedDate),
        ),

        shifts: buildCountTrend(
          range,
          shiftRecords.map((record) => record.shiftDate),
        ),

        attendanceRate: buildAttendanceRateTrend(range, attendanceRecords),
      };
    },

    // EVENT ANALYTICS

    async getEventAnalytics(
      coordinatorId: number,
      input: DashboardDateRangeInput,
    ): Promise<DashboardEventAnalytics> {
      const range = normalizeDashboardDateRange(input);

      const [statusRecords, categoryRecords] = await Promise.all([
        repository.getEventStatusDistribution(coordinatorId, range),

        repository.getEventCategoryDistribution(coordinatorId, range),
      ]);

      const statusCountMap = new Map(statusRecords.map((record) => [record.status, record.count]));

      const statusDistribution = EVENT_STATUSES.map((status) => ({
        status,
        count: statusCountMap.get(status) ?? 0,
      }));

      const categoryDistribution = [...categoryRecords].sort((a, b) => {
        if (b.count !== a.count) {
          return b.count - a.count;
        }

        return a.categoryName.localeCompare(b.categoryName, 'en') || a.categoryId - b.categoryId;
      });

      return {
        statusDistribution,
        categoryDistribution,
      };
    },

    // UPCOMING EVENTS

    async getUpcomingEvents(
      coordinatorId: number,
      limit: number = DEFAULT_UPCOMING_EVENTS_LIMIT,
    ): Promise<DashboardUpcomingEvent[]> {
      validateUpcomingEventsLimit(limit);

      const today = getDashboardToday();

      const records = await repository.getUpcomingEvents(coordinatorId, today, limit);

      return records.map((record) => ({
        eventId: record.eventId,
        title: record.title,
        categoryName: record.categoryName,
        location: record.location,
        address: record.address,

        startDate: formatDashboardDate(record.startDate),

        endDate: formatDashboardDate(record.endDate),

        status: record.status,
        totalShifts: record.totalShifts,
        totalQuota: record.totalQuota,
        assignedCount: record.assignedCount,

        staffingRate: calculateStaffingRate(record.assignedCount, record.totalQuota),
      }));
    },
  };
}
