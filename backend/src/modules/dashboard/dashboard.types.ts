import type { EventStatus } from '@prisma/client';

// DASHBOARD FOUNDATION

export type DashboardGranularity = 'DAY' | 'WEEK' | 'MONTH' | 'YEAR';

export interface DashboardDateRangeInput {
  startDate: string;
  endDate: string;
}

export interface DashboardDateRange {
  startDate: Date;
  endDate: Date;
  endExclusive: Date;
  granularity: DashboardGranularity;
}

export interface DashboardTimeBucket {
  key: string;
  label: string;
  startDate: Date;
  endExclusive: Date;
}

// OVERVIEW SUMMARY

export interface DashboardAttendanceCounts {
  present: number;
  absent: number;
  pending: number;
}

export interface DashboardOverviewSummary {
  totalEvents: number;
  totalVolunteers: number;
  totalShifts: number;
  attendanceRate: number | null;
}

export interface DashboardOverviewResult {
  summary: DashboardOverviewSummary;
}

// DYNAMIC AREA CHART

export interface DashboardTrendPoint {
  key: string;
  label: string;
  startDate: string;
  endDate: string;
  value: number | null;
}

export interface DashboardTrendSeries {
  granularity: DashboardGranularity;
  points: DashboardTrendPoint[];
}

export interface DashboardOverviewTrends {
  events: DashboardTrendSeries;
  volunteers: DashboardTrendSeries;
  shifts: DashboardTrendSeries;
  attendanceRate: DashboardTrendSeries;
}

// EVENT ANALYTICS

export interface DashboardEventStatusItem {
  status: EventStatus;
  count: number;
}

export interface DashboardEventCategoryItem {
  categoryId: number;
  categoryName: string;
  count: number;
}

export interface DashboardEventAnalytics {
  statusDistribution: DashboardEventStatusItem[];
  categoryDistribution: DashboardEventCategoryItem[];
}

// GRAPHQL INTERNAL PARENT TYPE

export interface DashboardOverviewParent {
  coordinatorId: number;
  input: DashboardDateRangeInput;
}

// Upcoming Events

export interface DashboardUpcomingEventRecord {
  eventId: number;
  title: string;
  categoryName: string;
  location: string;
  address: string;
  startDate: Date;
  endDate: Date;
  status: EventStatus;
  totalShifts: number;
  totalQuota: number;
  assignedCount: number;
}

export interface DashboardUpcomingEvent {
  eventId: number;
  title: string;
  categoryName: string;
  location: string;
  address: string;
  startDate: string;
  endDate: string;
  status: EventStatus;
  totalShifts: number;
  totalQuota: number;
  assignedCount: number;
  staffingRate: number | null;
}
export interface DashboardVolunteerSummary {
  totalVolunteers: number;
  assignedVolunteers: number;
  attendedVolunteers: number;
}

export interface DashboardVolunteersResult {
  summary: DashboardVolunteerSummary;
}

export interface DashboardVolunteersParent {
  coordinatorId: number;
  input: DashboardDateRangeInput;
}

// VOLUNTEER DYNAMIC TRENDS

export interface DashboardVolunteerTrendRecord {
  volunteerId: number;
  shiftDate: Date;
}

export interface DashboardVolunteerTrends {
  newVolunteers: DashboardTrendSeries;
  assignedVolunteers: DashboardTrendSeries;
  attendedVolunteers: DashboardTrendSeries;
}

// VOLUNTEER AVAILABILITY & SKILLS

export type DashboardAvailabilityStatus = 'AVAILABLE' | 'UNAVAILABLE' | 'UNKNOWN';

export interface DashboardAvailabilityItem {
  status: DashboardAvailabilityStatus;
  count: number;
}

export interface DashboardSkillItem {
  skillId: number;
  skillName: string;
  count: number;
}

// VOLUNTEER PARTICIPATION RANKING

export interface DashboardRankingInput extends DashboardDateRangeInput {
  search?: string | null;
  page?: number | null;
  pageSize?: number | null;
}

export interface DashboardRankingRecord {
  volunteerId: number;
  fullName: string;
  shiftId: number;
  eventId: number;
  attendanceStatus: 'PRESENT' | 'ABSENT' | 'PENDING' | null;
}

export interface DashboardRankingItem {
  rank: number;
  volunteerId: number;
  fullName: string;
  assignedShifts: number;
  attendedShifts: number;
  absentShifts: number;
  pendingShifts: number;
  participatedEvents: number;
  attendanceRate: number | null;
}

export interface DashboardRankingResult {
  topThree: DashboardRankingItem[];
  items: DashboardRankingItem[];
  totalCount: number;
  totalPages: number;
  page: number;
  pageSize: number;
}

// OPERATIONS DASHBOARD

export interface DashboardOperationsSummary {
  totalShifts: number;
  upcomingShifts: number;
  understaffedShifts: number;
}

export interface DashboardOperationsParent {
  coordinatorId: number;
  input: DashboardDateRangeInput;
}

export interface DashboardOperationsShiftRecord {
  shiftId: number;
  eventId: number;
  shiftName: string;
  eventTitle: string;
  eventStatus: EventStatus;
  eventStartDate: Date;
  shiftDate: Date;
  startTime: Date;
  endTime: Date;
  quota: number;
  assignedCount: number;
}

export interface DashboardOperationsTrends {
  totalShifts: DashboardTrendSeries;
  upcomingShifts: DashboardTrendSeries;
  understaffedShifts: DashboardTrendSeries;
}

export type DashboardHeatmapDay =
  'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';

export type DashboardHeatmapTimeSlot = 'MORNING' | 'AFTERNOON' | 'EVENING';

export interface DashboardHeatmapCell {
  dayOfWeek: DashboardHeatmapDay;
  timeSlot: DashboardHeatmapTimeSlot;
  count: number;
}

export interface DashboardAttentionItem {
  shiftId: number;
  eventId: number;
  eventTitle: string;
  shiftName: string;
  shiftDate: string;
  startTime: string;
  endTime: string;
  quota: number;
  assignedCount: number;
  missingCount: number;
  staffingRate: number;
}

export interface DashboardAttentionResult {
  totalCount: number;
  items: DashboardAttentionItem[];
}
