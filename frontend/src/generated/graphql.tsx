import { gql } from '@apollo/client';
import * as Apollo from '@apollo/client';
const defaultOptions = {} as const;
/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
export type AttendanceStatus =
  | 'ABSENT'
  | 'PENDING'
  | 'PRESENT';

export type AvailableShiftsFilterInput = {
  eventId?: number | null | undefined;
  onlyAvailable?: boolean | null | undefined;
  search?: string | null | undefined;
};

export type CoverageIssueType =
  | 'NO_EXPERIENCE'
  | 'SHORT_STAFF'
  | 'SKILL_GAP';

export type CreateEventInput = {
  address: string;
  categoryId: number;
  coordinatorId: number;
  description?: string | null | undefined;
  endDate: string;
  location: string;
  startDate: string;
  status?: EventStatus | null | undefined;
  title: string;
};

export type CreateScheduleInput = {
  isAssigned?: boolean | null | undefined;
  notes?: string | null | undefined;
  shiftId: number;
  volunteerId: number;
};

export type CreateShiftInput = {
  description?: string | null | undefined;
  endTime: string;
  eventId: number;
  expRequired?: boolean | null | undefined;
  quota: number;
  shiftDate: string;
  shiftName: string;
  skillIds?: Array<number> | null | undefined;
  startTime: string;
};

export type CreateVolunteerInput = {
  dateOfBirth?: string | null | undefined;
  email: string;
  fullName: string;
  gender?: VolunteerGender | null | undefined;
  location?: string | null | undefined;
  phone?: string | null | undefined;
  skillIds?: Array<number> | null | undefined;
};

export type DashboardAvailabilityStatus =
  | 'AVAILABLE'
  | 'UNAVAILABLE'
  | 'UNKNOWN';

export type DashboardDateRangeInput = {
  endDate: string;
  startDate: string;
};

export type DashboardGranularity =
  | 'DAY'
  | 'MONTH'
  | 'WEEK'
  | 'YEAR';

export type DashboardHeatmapDay =
  | 'FRIDAY'
  | 'MONDAY'
  | 'SATURDAY'
  | 'SUNDAY'
  | 'THURSDAY'
  | 'TUESDAY'
  | 'WEDNESDAY';

export type DashboardHeatmapTimeSlot =
  | 'AFTERNOON'
  | 'EVENING'
  | 'MORNING';

export type DashboardRankingInput = {
  endDate: string;
  page?: number;
  pageSize?: number;
  search?: string | null | undefined;
  startDate: string;
};

export type EventFilter = {
  categoryId?: number | null | undefined;
  endDateFrom?: string | null | undefined;
  endDateTo?: string | null | undefined;
  location?: string | null | undefined;
  search?: string | null | undefined;
  startDateFrom?: string | null | undefined;
  startDateTo?: string | null | undefined;
  status?: EventStatus | null | undefined;
};

export type EventSort = {
  direction?: SortDirection | null | undefined;
  field?: EventSortField | null | undefined;
};

export type EventSortField =
  | 'CREATED_AT'
  | 'START_DATE'
  | 'TITLE';

export type EventStatus =
  | 'CANCELLED'
  | 'COMPLETED'
  | 'DRAFT'
  | 'IN_PROGRESS'
  | 'UPCOMING';

export type PageInput = {
  limit?: number | null | undefined;
  page?: number | null | undefined;
};

export type ScheduleState =
  | 'ASSIGNED'
  | 'INACTIVE'
  | 'WAITLISTED';

export type ShiftQrStatus =
  | 'ACTIVE'
  | 'AVAILABLE'
  | 'EXPIRED'
  | 'NOT_AVAILABLE'
  | 'UNAVAILABLE';

export type SortDirection =
  | 'ASC'
  | 'DESC';

export type UnresolvedReason =
  | 'ALREADY_SUGGESTED'
  | 'NO_CANDIDATES'
  | 'NO_EXPERIENCED_CANDIDATE'
  | 'NO_SKILLED_CANDIDATE'
  | 'SHIFT_FULL'
  | 'TIME_OVERLAP';

export type UpdateEventInput = {
  address?: string | null | undefined;
  categoryId?: number | null | undefined;
  coordinatorId?: number | null | undefined;
  description?: string | null | undefined;
  endDate?: string | null | undefined;
  location?: string | null | undefined;
  startDate?: string | null | undefined;
  status?: EventStatus | null | undefined;
  title?: string | null | undefined;
};

export type UpdateScheduleInput = {
  isAssigned?: boolean | null | undefined;
  notes?: string | null | undefined;
};

export type UpdateShiftInput = {
  description?: string | null | undefined;
  endTime?: string | null | undefined;
  expRequired?: boolean | null | undefined;
  quota?: number | null | undefined;
  shiftDate?: string | null | undefined;
  shiftName?: string | null | undefined;
  skillIds?: Array<number> | null | undefined;
  startTime?: string | null | undefined;
};

export type UpdateUserProfileInput = {
  dateOfBirth?: string | null | undefined;
  fullName?: string | null | undefined;
  gender?: UserProfileGender | null | undefined;
  isAvailable?: boolean | null | undefined;
  location?: string | null | undefined;
  phone?: string | null | undefined;
  skillIds?: Array<number> | null | undefined;
};

export type UserProfileGender =
  | 'FEMALE'
  | 'MALE'
  | 'OTHER';

export type UserRole =
  | 'COORDINATOR'
  | 'VOLUNTEER';

export type VolunteerGender =
  | 'FEMALE'
  | 'MALE'
  | 'OTHER';

export type VolunteerListInput = {
  accountStatus?: VolunteerStatus | null | undefined;
  location?: string | null | undefined;
  page?: number | null | undefined;
  pageSize?: number | null | undefined;
  search?: string | null | undefined;
  skillId?: number | null | undefined;
};

export type VolunteerStatus =
  | 'ACTIVE'
  | 'INACTIVE';

export type GetAttendanceEventsQueryVariables = Exact<{ [key: string]: never; }>;


export type GetAttendanceEventsQuery = { events: Array<{ id: number, coordinatorId: number, title: string, status: EventStatus }> };

export type GetAttendanceRosterQueryVariables = Exact<{
  eventId?: number | null | undefined;
  shiftId?: number | null | undefined;
}>;


export type GetAttendanceRosterQuery = { attendanceRoster: Array<{ volunteerId: number, shiftId: number, eventTitle: string, checkinTime: string | null, status: AttendanceStatus, hasAttendanceRecord: boolean, volunteer: { id: number, email: string, fullName: string, role: UserRole }, shift: { id: number, eventId: number, shiftName: string, shiftDate: string, startTime: string, endTime: string, quota: number } }> };

export type GetAttendancesQueryVariables = Exact<{
  shiftId?: number | null | undefined;
  volunteerId?: number | null | undefined;
  status?: AttendanceStatus | null | undefined;
}>;


export type GetAttendancesQuery = { attendances: Array<{ volunteerId: number, shiftId: number, checkinTime: string | null, status: AttendanceStatus, volunteer: { id: number, email: string, fullName: string, role: UserRole } | null, shift: { id: number, eventId: number, shiftName: string, shiftDate: string, startTime: string, endTime: string, quota: number } | null }> };

export type GetMyAttendancesQueryVariables = Exact<{ [key: string]: never; }>;


export type GetMyAttendancesQuery = { myAttendances: Array<{ volunteerId: number, shiftId: number, checkinTime: string | null, status: AttendanceStatus, volunteer: { id: number, email: string, fullName: string, role: UserRole } | null, shift: { id: number, eventId: number, shiftName: string, shiftDate: string, startTime: string, endTime: string, quota: number } | null }> };

export type GetShiftQrStatusQueryVariables = Exact<{
  shiftId: number;
}>;


export type GetShiftQrStatusQuery = { shiftQRStatus: { shiftId: number, status: ShiftQrStatus, opensAt: string, expiresAt: string, serverTime: string } };

export type GenerateShiftQrMutationVariables = Exact<{
  shiftId: number;
}>;


export type GenerateShiftQrMutation = { generateShiftQR: { shiftId: number, token: string, opensAt: string, expiresAt: string, serverTime: string } };

export type CheckInWithQrMutationVariables = Exact<{
  token: string;
}>;


export type CheckInWithQrMutation = { checkInWithQR: { volunteerId: number, shiftId: number, status: AttendanceStatus, checkinTime: string | null, shift: { id: number, eventId: number, shiftName: string, shiftDate: string, startTime: string, endTime: string } | null } };

export type LoginMutationVariables = Exact<{
  email: string;
  password: string;
}>;


export type LoginMutation = { login: { token: string } };

export type AuthMeQueryVariables = Exact<{ [key: string]: never; }>;


export type AuthMeQuery = { me: { id: number, email: string, fullName: string, role: UserRole } | null };

export type ForgotPasswordMutationVariables = Exact<{
  email: string;
}>;


export type ForgotPasswordMutation = { forgotPassword: boolean };

export type RegisterMutationVariables = Exact<{
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
}>;


export type RegisterMutation = { register: { id: number, email: string, fullName: string, role: UserRole, isEmailVerified: boolean } };

export type VerifyEmailMutationVariables = Exact<{
  token: string;
}>;


export type VerifyEmailMutation = { verifyEmail: boolean };

export type ResetPasswordMutationVariables = Exact<{
  token: string;
  newPassword: string;
}>;


export type ResetPasswordMutation = { resetPassword: boolean };

export type GetEventsQueryVariables = Exact<{ [key: string]: never; }>;


export type GetEventsQuery = { events: Array<{ id: number, title: string, status: EventStatus, location: string, startDate: string, endDate: string, category: { id: number, categoryName: string } | null }> };

export type SearchEventsQueryVariables = Exact<{
  filter?: EventFilter | null | undefined;
  page?: PageInput | null | undefined;
  sort?: EventSort | null | undefined;
}>;


export type SearchEventsQuery = { searchEvents: { totalCount: number, page: number, limit: number, hasMore: boolean, items: Array<{ id: number, coordinatorId: number, categoryId: number, title: string, description: string | null, location: string, address: string, startDate: string, endDate: string, status: EventStatus, category: { id: number, categoryName: string } | null }> } };

export type GetEventQueryVariables = Exact<{
  id: number;
}>;


export type GetEventQuery = { event: { id: number, coordinatorId: number, categoryId: number, title: string, description: string | null, location: string, address: string, startDate: string, endDate: string, status: EventStatus, category: { id: number, categoryName: string } | null } | null };

export type GetEventCategoriesQueryVariables = Exact<{ [key: string]: never; }>;


export type GetEventCategoriesQuery = { eventCategories: Array<{ id: number, categoryName: string }> };

export type GetCurrentUserQueryVariables = Exact<{ [key: string]: never; }>;


export type GetCurrentUserQuery = { me: { id: number, role: UserRole } | null };

export type CreateEventMutationVariables = Exact<{
  input: CreateEventInput;
}>;


export type CreateEventMutation = { createEvent: { id: number, coordinatorId: number, categoryId: number, title: string, description: string | null, location: string, address: string, startDate: string, endDate: string, status: EventStatus, category: { id: number, categoryName: string } | null } };

export type UpdateEventMutationVariables = Exact<{
  id: number;
  input: UpdateEventInput;
}>;


export type UpdateEventMutation = { updateEvent: { id: number, coordinatorId: number, categoryId: number, title: string, description: string | null, location: string, address: string, startDate: string, endDate: string, status: EventStatus, category: { id: number, categoryName: string } | null } };

export type DeleteEventMutationVariables = Exact<{
  id: number;
}>;


export type DeleteEventMutation = { deleteEvent: boolean };

export type DashboardTrendFieldsFragment = { granularity: DashboardGranularity, points: Array<{ key: string, label: string, startDate: string, endDate: string, value: number | null }> };

export type GetDashboardOverviewQueryVariables = Exact<{
  input: DashboardDateRangeInput;
  upcomingLimit?: number;
}>;


export type GetDashboardOverviewQuery = { dashboardOverview: { summary: { totalEvents: number, totalVolunteers: number, totalShifts: number, attendanceRate: number | null }, trends: { events: { granularity: DashboardGranularity, points: Array<{ key: string, label: string, startDate: string, endDate: string, value: number | null }> }, volunteers: { granularity: DashboardGranularity, points: Array<{ key: string, label: string, startDate: string, endDate: string, value: number | null }> }, shifts: { granularity: DashboardGranularity, points: Array<{ key: string, label: string, startDate: string, endDate: string, value: number | null }> }, attendanceRate: { granularity: DashboardGranularity, points: Array<{ key: string, label: string, startDate: string, endDate: string, value: number | null }> } }, eventAnalytics: { statusDistribution: Array<{ status: EventStatus, count: number }>, categoryDistribution: Array<{ categoryId: number, categoryName: string, count: number }> }, upcomingEvents: Array<{ eventId: number, title: string, categoryName: string, location: string, address: string, startDate: string, endDate: string, status: EventStatus, totalShifts: number, totalQuota: number, assignedCount: number, staffingRate: number | null }> } };

export type GetDashboardVolunteersQueryVariables = Exact<{
  input: DashboardDateRangeInput;
}>;


export type GetDashboardVolunteersQuery = { dashboardVolunteers: { summary: { totalVolunteers: number, assignedVolunteers: number, attendedVolunteers: number }, trends: { newVolunteers: { granularity: DashboardGranularity, points: Array<{ key: string, label: string, startDate: string, endDate: string, value: number | null }> }, assignedVolunteers: { granularity: DashboardGranularity, points: Array<{ key: string, label: string, startDate: string, endDate: string, value: number | null }> }, attendedVolunteers: { granularity: DashboardGranularity, points: Array<{ key: string, label: string, startDate: string, endDate: string, value: number | null }> } }, availability: Array<{ status: DashboardAvailabilityStatus, count: number }>, skillsDistribution: Array<{ skillId: number, skillName: string, count: number }> } };

export type DashboardRankingFieldsFragment = { rank: number, volunteerId: number, fullName: string, assignedShifts: number, attendedShifts: number, absentShifts: number, pendingShifts: number, participatedEvents: number, attendanceRate: number | null };

export type GetVolunteerRankingQueryVariables = Exact<{
  input: DashboardRankingInput;
}>;


export type GetVolunteerRankingQuery = { volunteerRanking: { totalCount: number, totalPages: number, page: number, pageSize: number, topThree: Array<{ rank: number, volunteerId: number, fullName: string, assignedShifts: number, attendedShifts: number, absentShifts: number, pendingShifts: number, participatedEvents: number, attendanceRate: number | null }>, items: Array<{ rank: number, volunteerId: number, fullName: string, assignedShifts: number, attendedShifts: number, absentShifts: number, pendingShifts: number, participatedEvents: number, attendanceRate: number | null }> } };

export type GetDashboardOperationsQueryVariables = Exact<{
  input: DashboardDateRangeInput;
  attentionLimit?: number;
}>;


export type GetDashboardOperationsQuery = { dashboardOperations: { summary: { totalShifts: number, upcomingShifts: number, understaffedShifts: number }, trends: { totalShifts: { granularity: DashboardGranularity, points: Array<{ key: string, label: string, startDate: string, endDate: string, value: number | null }> }, upcomingShifts: { granularity: DashboardGranularity, points: Array<{ key: string, label: string, startDate: string, endDate: string, value: number | null }> }, understaffedShifts: { granularity: DashboardGranularity, points: Array<{ key: string, label: string, startDate: string, endDate: string, value: number | null }> } }, weeklyActivityHeatmap: Array<{ dayOfWeek: DashboardHeatmapDay, timeSlot: DashboardHeatmapTimeSlot, count: number }>, attentionRequired: { totalCount: number, items: Array<{ shiftId: number, eventId: number, eventTitle: string, shiftName: string, shiftDate: string, startTime: string, endTime: string, quota: number, assignedCount: number, missingCount: number, staffingRate: number }> } } };

export type HealthQueryVariables = Exact<{ [key: string]: never; }>;


export type HealthQuery = { health: { status: string } };

export type MeProfileQueryVariables = Exact<{ [key: string]: never; }>;


export type MeProfileQuery = { meProfile: { id: number, fullName: string, email: string, phone: string | null, role: string, skills: Array<{ id: number, name: string }> } };

export type UpdateUserProfileMutationVariables = Exact<{
  input: UpdateUserProfileInput;
}>;


export type UpdateUserProfileMutation = { updateUserProfile: { id: number, fullName: string, email: string, phone: string | null, role: string, skills: Array<{ id: number, name: string }> } };

export type PlanEventScheduleQueryVariables = Exact<{
  eventId: number;
}>;


export type PlanEventScheduleQuery = { planEventSchedule: { metrics: { shiftsConsidered: number, assigned: number, openSlots: number, flaggedAssignments: number, openIssues: number, suggestions: number }, shifts: Array<{ shiftId: number, shiftName: string, shiftDate: string, startTime: string, endTime: string, requiredSkills: Array<string>, expRequired: boolean, quota: number, assigned: number, openSlots: number, activeAssigned: number, issues: Array<{ type: CoverageIssueType, detail: string, resolvedBySuggestions: boolean, unresolvedReason: UnresolvedReason | null }>, suggestions: Array<{ volunteerId: number, volunteerName: string, waitlistedAt: string, fixes: Array<string> }>, warnings: Array<{ volunteerId: number, volunteerName: string, inactive: boolean, hasTimeConflict: boolean }> }> } };

export type GetSchedulesQueryVariables = Exact<{
  shiftId?: number | null | undefined;
  volunteerId?: number | null | undefined;
  isAssigned?: boolean | null | undefined;
}>;


export type GetSchedulesQuery = { schedules: Array<{ volunteerId: number, shiftId: number, isAssigned: boolean, state: ScheduleState, notes: string | null, createdAt: string, updatedAt: string, volunteer: { id: number, email: string, fullName: string, role: UserRole, isEmailVerified: boolean } | null, shift: { id: number, eventId: number, shiftName: string, shiftDate: string, startTime: string, endTime: string, quota: number } | null }> };

export type GetMySchedulesQueryVariables = Exact<{ [key: string]: never; }>;


export type GetMySchedulesQuery = { mySchedules: Array<{ volunteerId: number, shiftId: number, isAssigned: boolean, state: ScheduleState, notes: string | null, createdAt: string, updatedAt: string, volunteer: { id: number, email: string, fullName: string, role: UserRole, isEmailVerified: boolean } | null, shift: { id: number, eventId: number, shiftName: string, shiftDate: string, startTime: string, endTime: string, quota: number } | null }> };

export type GetScheduleFormOptionsQueryVariables = Exact<{ [key: string]: never; }>;


export type GetScheduleFormOptionsQuery = { events: Array<{ id: number, title: string, status: EventStatus }>, volunteers: { items: Array<{ id: number, fullName: string, email: string }> }, allVolunteers: { items: Array<{ id: number, fullName: string, skills: Array<{ id: number, name: string }> }> } };

export type CreateScheduleMutationVariables = Exact<{
  input: CreateScheduleInput;
}>;


export type CreateScheduleMutation = { createSchedule: { volunteerId: number, shiftId: number, isAssigned: boolean, state: ScheduleState, notes: string | null, createdAt: string, updatedAt: string, volunteer: { id: number, email: string, fullName: string, role: UserRole, isEmailVerified: boolean } | null, shift: { id: number, eventId: number, shiftName: string, shiftDate: string, startTime: string, endTime: string, quota: number } | null } };

export type UpdateScheduleMutationVariables = Exact<{
  volunteerId: number;
  shiftId: number;
  input: UpdateScheduleInput;
}>;


export type UpdateScheduleMutation = { updateSchedule: { volunteerId: number, shiftId: number, isAssigned: boolean, state: ScheduleState, notes: string | null, createdAt: string, updatedAt: string, volunteer: { id: number, email: string, fullName: string, role: UserRole, isEmailVerified: boolean } | null, shift: { id: number, eventId: number, shiftName: string, shiftDate: string, startTime: string, endTime: string, quota: number } | null } };

export type DeleteScheduleMutationVariables = Exact<{
  volunteerId: number;
  shiftId: number;
}>;


export type DeleteScheduleMutation = { deleteSchedule: boolean };

export type SignUpForShiftMutationVariables = Exact<{
  shiftId: number;
}>;


export type SignUpForShiftMutation = { signUpForShift: { volunteerId: number, shiftId: number, isAssigned: boolean, state: ScheduleState, notes: string | null } };

export type CancelSignupMutationVariables = Exact<{
  shiftId: number;
  note?: string | null | undefined;
}>;


export type CancelSignupMutation = { cancelSignup: { volunteerId: number, shiftId: number, isAssigned: boolean, state: ScheduleState, notes: string | null } };

export type JoinShiftWaitlistMutationVariables = Exact<{
  shiftId: number;
}>;


export type JoinShiftWaitlistMutation = { joinShiftWaitlist: { shiftId: number, volunteerId: number, state: ScheduleState } };

export type LeaveShiftWaitlistMutationVariables = Exact<{
  shiftId: number;
}>;


export type LeaveShiftWaitlistMutation = { leaveShiftWaitlist: { shiftId: number, volunteerId: number, state: ScheduleState } };

export type JoinEventWaitlistMutationVariables = Exact<{
  eventId: number;
}>;


export type JoinEventWaitlistMutation = { joinEventWaitlist: Array<{ shiftId: number, volunteerId: number, state: ScheduleState }> };

export type LeaveEventWaitlistMutationVariables = Exact<{
  eventId: number;
}>;


export type LeaveEventWaitlistMutation = { leaveEventWaitlist: Array<{ shiftId: number, volunteerId: number, state: ScheduleState }> };

export type PromoteFromWaitlistMutationVariables = Exact<{
  shiftId: number;
  volunteerId: number;
}>;


export type PromoteFromWaitlistMutation = { promoteFromWaitlist: { shiftId: number, volunteerId: number, state: ScheduleState } };

export type GetShiftsQueryVariables = Exact<{
  eventId: number;
}>;


export type GetShiftsQuery = { shifts: Array<{ id: number, eventId: number, shiftName: string, shiftDate: string, startTime: string, endTime: string, quota: number, description: string | null, expRequired: boolean, signedUpCount: number, slotsLeft: number, requiredSkills: Array<{ id: number, name: string }> }> };

export type CreateShiftMutationVariables = Exact<{
  input: CreateShiftInput;
}>;


export type CreateShiftMutation = { createShift: { id: number, eventId: number, shiftName: string, shiftDate: string, startTime: string, endTime: string, quota: number, description: string | null, expRequired: boolean, signedUpCount: number, slotsLeft: number, requiredSkills: Array<{ id: number, name: string }> } };

export type UpdateShiftMutationVariables = Exact<{
  id: number;
  input: UpdateShiftInput;
}>;


export type UpdateShiftMutation = { updateShift: { id: number, eventId: number, shiftName: string, shiftDate: string, startTime: string, endTime: string, quota: number, description: string | null, expRequired: boolean, signedUpCount: number, slotsLeft: number, requiredSkills: Array<{ id: number, name: string }> } };

export type DeleteShiftMutationVariables = Exact<{
  id: number;
}>;


export type DeleteShiftMutation = { deleteShift: boolean };

export type AvailableShiftsQueryVariables = Exact<{
  filter?: AvailableShiftsFilterInput | null | undefined;
}>;


export type AvailableShiftsQuery = { availableShifts: Array<{ id: number, eventId: number, shiftName: string, shiftDate: string, startTime: string, endTime: string, quota: number, description: string | null, expRequired: boolean, signedUpCount: number, slotsLeft: number, viewerSignedUp: boolean, hasTimeConflict: boolean, canApply: boolean, viewerWaitlisted: boolean, canJoinWaitlist: boolean, requiredSkills: Array<{ id: number, name: string }>, conflictingShifts: Array<{ shiftId: number, shiftName: string, startTime: string, endTime: string }> }> };

export type GetSkillsQueryVariables = Exact<{ [key: string]: never; }>;


export type GetSkillsQuery = { skills: Array<{ id: number, name: string }> };

export type VolunteerListFieldsFragment = { id: number, fullName: string, location: string | null, accountStatus: VolunteerStatus, isAvailable: boolean, hasDirectRelationship: boolean, hasScheduleRelationship: boolean, canRemove: boolean, canAddExisting: boolean, skills: Array<{ id: number, name: string }> };

export type VolunteerPageFieldsFragment = { totalCount: number, page: number, pageSize: number, totalPages: number, items: Array<{ id: number, fullName: string, location: string | null, accountStatus: VolunteerStatus, isAvailable: boolean, hasDirectRelationship: boolean, hasScheduleRelationship: boolean, canRemove: boolean, canAddExisting: boolean, skills: Array<{ id: number, name: string }> }>, tabCounts: { myVolunteersCount: number, allVolunteersCount: number } };

export type GetMyVolunteersQueryVariables = Exact<{
  input?: VolunteerListInput | null | undefined;
}>;


export type GetMyVolunteersQuery = { myVolunteers: { totalCount: number, page: number, pageSize: number, totalPages: number, items: Array<{ id: number, fullName: string, location: string | null, accountStatus: VolunteerStatus, isAvailable: boolean, hasDirectRelationship: boolean, hasScheduleRelationship: boolean, canRemove: boolean, canAddExisting: boolean, skills: Array<{ id: number, name: string }> }>, tabCounts: { myVolunteersCount: number, allVolunteersCount: number } } };

export type GetAllVolunteersQueryVariables = Exact<{
  input?: VolunteerListInput | null | undefined;
}>;


export type GetAllVolunteersQuery = { allVolunteers: { totalCount: number, page: number, pageSize: number, totalPages: number, items: Array<{ id: number, fullName: string, location: string | null, accountStatus: VolunteerStatus, isAvailable: boolean, hasDirectRelationship: boolean, hasScheduleRelationship: boolean, canRemove: boolean, canAddExisting: boolean, skills: Array<{ id: number, name: string }> }>, tabCounts: { myVolunteersCount: number, allVolunteersCount: number } } };

export type GetVolunteerProfileQueryVariables = Exact<{
  volunteerId: number;
}>;


export type GetVolunteerProfileQuery = { volunteerProfile: { id: number, fullName: string, location: string | null, accountStatus: VolunteerStatus, isAvailable: boolean, canViewPrivateProfile: boolean, skills: Array<{ id: number, name: string }>, privateProfile: { email: string, phoneNumber: string | null, dateOfBirth: string | null, gender: VolunteerGender | null } | null } };

export type GetVolunteerFilterOptionsQueryVariables = Exact<{ [key: string]: never; }>;


export type GetVolunteerFilterOptionsQuery = { volunteerFilterOptions: { locations: Array<string>, skills: Array<{ id: number, name: string }> } };

export type CreateVolunteerMutationVariables = Exact<{
  input: CreateVolunteerInput;
}>;


export type CreateVolunteerMutation = { createVolunteer: { success: boolean, message: string, volunteerId: number | null, emailSent: boolean | null } };

export type AddExistingVolunteerMutationVariables = Exact<{
  volunteerId: number;
}>;


export type AddExistingVolunteerMutation = { addExistingVolunteer: { success: boolean, message: string, volunteerId: number | null } };

export type RemoveVolunteerMutationVariables = Exact<{
  volunteerId: number;
}>;


export type RemoveVolunteerMutation = { removeVolunteer: { success: boolean, message: string, volunteerId: number | null, stillInMyVolunteers: boolean } };

export const DashboardTrendFieldsFragmentDoc = gql`
    fragment DashboardTrendFields on DashboardTrendSeries {
  granularity
  points {
    key
    label
    startDate
    endDate
    value
  }
}
    `;
export const DashboardRankingFieldsFragmentDoc = gql`
    fragment DashboardRankingFields on DashboardRankingItem {
  rank
  volunteerId
  fullName
  assignedShifts
  attendedShifts
  absentShifts
  pendingShifts
  participatedEvents
  attendanceRate
}
    `;
export const VolunteerListFieldsFragmentDoc = gql`
    fragment VolunteerListFields on VolunteerListItem {
  id
  fullName
  location
  skills {
    id
    name
  }
  accountStatus
  isAvailable
  hasDirectRelationship
  hasScheduleRelationship
  canRemove
  canAddExisting
}
    `;
export const VolunteerPageFieldsFragmentDoc = gql`
    fragment VolunteerPageFields on VolunteerListPage {
  items {
    ...VolunteerListFields
  }
  totalCount
  page
  pageSize
  totalPages
  tabCounts {
    myVolunteersCount
    allVolunteersCount
  }
}
    `;
export const GetAttendanceEventsDocument = gql`
    query GetAttendanceEvents {
  events {
    id
    coordinatorId
    title
    status
  }
}
    `;

/**
 * __useGetAttendanceEventsQuery__
 *
 * To run a query within a React component, call `useGetAttendanceEventsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAttendanceEventsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetAttendanceEventsQuery({
 *   variables: {
 *   },
 * });
 */
export function useGetAttendanceEventsQuery(baseOptions?: Apollo.QueryHookOptions<GetAttendanceEventsQuery, GetAttendanceEventsQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetAttendanceEventsQuery, GetAttendanceEventsQueryVariables>(GetAttendanceEventsDocument, options);
      }
export function useGetAttendanceEventsLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetAttendanceEventsQuery, GetAttendanceEventsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetAttendanceEventsQuery, GetAttendanceEventsQueryVariables>(GetAttendanceEventsDocument, options);
        }
// @ts-ignore
export function useGetAttendanceEventsSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<GetAttendanceEventsQuery, GetAttendanceEventsQueryVariables>): Apollo.UseSuspenseQueryResult<GetAttendanceEventsQuery, GetAttendanceEventsQueryVariables>;
export function useGetAttendanceEventsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetAttendanceEventsQuery, GetAttendanceEventsQueryVariables>): Apollo.UseSuspenseQueryResult<GetAttendanceEventsQuery | undefined, GetAttendanceEventsQueryVariables>;
export function useGetAttendanceEventsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetAttendanceEventsQuery, GetAttendanceEventsQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetAttendanceEventsQuery, GetAttendanceEventsQueryVariables>(GetAttendanceEventsDocument, options);
        }
export type GetAttendanceEventsQueryHookResult = ReturnType<typeof useGetAttendanceEventsQuery>;
export type GetAttendanceEventsLazyQueryHookResult = ReturnType<typeof useGetAttendanceEventsLazyQuery>;
export type GetAttendanceEventsSuspenseQueryHookResult = ReturnType<typeof useGetAttendanceEventsSuspenseQuery>;
export type GetAttendanceEventsQueryResult = Apollo.QueryResult<GetAttendanceEventsQuery, GetAttendanceEventsQueryVariables>;
export const GetAttendanceRosterDocument = gql`
    query GetAttendanceRoster($eventId: Int, $shiftId: Int) {
  attendanceRoster(eventId: $eventId, shiftId: $shiftId) {
    volunteerId
    shiftId
    eventTitle
    checkinTime
    status
    hasAttendanceRecord
    volunteer {
      id
      email
      fullName
      role
    }
    shift {
      id
      eventId
      shiftName
      shiftDate
      startTime
      endTime
      quota
    }
  }
}
    `;

/**
 * __useGetAttendanceRosterQuery__
 *
 * To run a query within a React component, call `useGetAttendanceRosterQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAttendanceRosterQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetAttendanceRosterQuery({
 *   variables: {
 *      eventId: // value for 'eventId'
 *      shiftId: // value for 'shiftId'
 *   },
 * });
 */
export function useGetAttendanceRosterQuery(baseOptions?: Apollo.QueryHookOptions<GetAttendanceRosterQuery, GetAttendanceRosterQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetAttendanceRosterQuery, GetAttendanceRosterQueryVariables>(GetAttendanceRosterDocument, options);
      }
export function useGetAttendanceRosterLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetAttendanceRosterQuery, GetAttendanceRosterQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetAttendanceRosterQuery, GetAttendanceRosterQueryVariables>(GetAttendanceRosterDocument, options);
        }
// @ts-ignore
export function useGetAttendanceRosterSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<GetAttendanceRosterQuery, GetAttendanceRosterQueryVariables>): Apollo.UseSuspenseQueryResult<GetAttendanceRosterQuery, GetAttendanceRosterQueryVariables>;
export function useGetAttendanceRosterSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetAttendanceRosterQuery, GetAttendanceRosterQueryVariables>): Apollo.UseSuspenseQueryResult<GetAttendanceRosterQuery | undefined, GetAttendanceRosterQueryVariables>;
export function useGetAttendanceRosterSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetAttendanceRosterQuery, GetAttendanceRosterQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetAttendanceRosterQuery, GetAttendanceRosterQueryVariables>(GetAttendanceRosterDocument, options);
        }
export type GetAttendanceRosterQueryHookResult = ReturnType<typeof useGetAttendanceRosterQuery>;
export type GetAttendanceRosterLazyQueryHookResult = ReturnType<typeof useGetAttendanceRosterLazyQuery>;
export type GetAttendanceRosterSuspenseQueryHookResult = ReturnType<typeof useGetAttendanceRosterSuspenseQuery>;
export type GetAttendanceRosterQueryResult = Apollo.QueryResult<GetAttendanceRosterQuery, GetAttendanceRosterQueryVariables>;
export const GetAttendancesDocument = gql`
    query GetAttendances($shiftId: Int, $volunteerId: Int, $status: AttendanceStatus) {
  attendances(shiftId: $shiftId, volunteerId: $volunteerId, status: $status) {
    volunteerId
    shiftId
    checkinTime
    status
    volunteer {
      id
      email
      fullName
      role
    }
    shift {
      id
      eventId
      shiftName
      shiftDate
      startTime
      endTime
      quota
    }
  }
}
    `;

/**
 * __useGetAttendancesQuery__
 *
 * To run a query within a React component, call `useGetAttendancesQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAttendancesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetAttendancesQuery({
 *   variables: {
 *      shiftId: // value for 'shiftId'
 *      volunteerId: // value for 'volunteerId'
 *      status: // value for 'status'
 *   },
 * });
 */
export function useGetAttendancesQuery(baseOptions?: Apollo.QueryHookOptions<GetAttendancesQuery, GetAttendancesQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetAttendancesQuery, GetAttendancesQueryVariables>(GetAttendancesDocument, options);
      }
export function useGetAttendancesLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetAttendancesQuery, GetAttendancesQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetAttendancesQuery, GetAttendancesQueryVariables>(GetAttendancesDocument, options);
        }
// @ts-ignore
export function useGetAttendancesSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<GetAttendancesQuery, GetAttendancesQueryVariables>): Apollo.UseSuspenseQueryResult<GetAttendancesQuery, GetAttendancesQueryVariables>;
export function useGetAttendancesSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetAttendancesQuery, GetAttendancesQueryVariables>): Apollo.UseSuspenseQueryResult<GetAttendancesQuery | undefined, GetAttendancesQueryVariables>;
export function useGetAttendancesSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetAttendancesQuery, GetAttendancesQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetAttendancesQuery, GetAttendancesQueryVariables>(GetAttendancesDocument, options);
        }
export type GetAttendancesQueryHookResult = ReturnType<typeof useGetAttendancesQuery>;
export type GetAttendancesLazyQueryHookResult = ReturnType<typeof useGetAttendancesLazyQuery>;
export type GetAttendancesSuspenseQueryHookResult = ReturnType<typeof useGetAttendancesSuspenseQuery>;
export type GetAttendancesQueryResult = Apollo.QueryResult<GetAttendancesQuery, GetAttendancesQueryVariables>;
export const GetMyAttendancesDocument = gql`
    query GetMyAttendances {
  myAttendances {
    volunteerId
    shiftId
    checkinTime
    status
    volunteer {
      id
      email
      fullName
      role
    }
    shift {
      id
      eventId
      shiftName
      shiftDate
      startTime
      endTime
      quota
    }
  }
}
    `;

/**
 * __useGetMyAttendancesQuery__
 *
 * To run a query within a React component, call `useGetMyAttendancesQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetMyAttendancesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetMyAttendancesQuery({
 *   variables: {
 *   },
 * });
 */
export function useGetMyAttendancesQuery(baseOptions?: Apollo.QueryHookOptions<GetMyAttendancesQuery, GetMyAttendancesQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetMyAttendancesQuery, GetMyAttendancesQueryVariables>(GetMyAttendancesDocument, options);
      }
export function useGetMyAttendancesLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetMyAttendancesQuery, GetMyAttendancesQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetMyAttendancesQuery, GetMyAttendancesQueryVariables>(GetMyAttendancesDocument, options);
        }
// @ts-ignore
export function useGetMyAttendancesSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<GetMyAttendancesQuery, GetMyAttendancesQueryVariables>): Apollo.UseSuspenseQueryResult<GetMyAttendancesQuery, GetMyAttendancesQueryVariables>;
export function useGetMyAttendancesSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetMyAttendancesQuery, GetMyAttendancesQueryVariables>): Apollo.UseSuspenseQueryResult<GetMyAttendancesQuery | undefined, GetMyAttendancesQueryVariables>;
export function useGetMyAttendancesSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetMyAttendancesQuery, GetMyAttendancesQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetMyAttendancesQuery, GetMyAttendancesQueryVariables>(GetMyAttendancesDocument, options);
        }
export type GetMyAttendancesQueryHookResult = ReturnType<typeof useGetMyAttendancesQuery>;
export type GetMyAttendancesLazyQueryHookResult = ReturnType<typeof useGetMyAttendancesLazyQuery>;
export type GetMyAttendancesSuspenseQueryHookResult = ReturnType<typeof useGetMyAttendancesSuspenseQuery>;
export type GetMyAttendancesQueryResult = Apollo.QueryResult<GetMyAttendancesQuery, GetMyAttendancesQueryVariables>;
export const GetShiftQrStatusDocument = gql`
    query GetShiftQRStatus($shiftId: Int!) {
  shiftQRStatus(shiftId: $shiftId) {
    shiftId
    status
    opensAt
    expiresAt
    serverTime
  }
}
    `;

/**
 * __useGetShiftQrStatusQuery__
 *
 * To run a query within a React component, call `useGetShiftQrStatusQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetShiftQrStatusQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetShiftQrStatusQuery({
 *   variables: {
 *      shiftId: // value for 'shiftId'
 *   },
 * });
 */
export function useGetShiftQrStatusQuery(baseOptions: Apollo.QueryHookOptions<GetShiftQrStatusQuery, GetShiftQrStatusQueryVariables> & ({ variables: GetShiftQrStatusQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetShiftQrStatusQuery, GetShiftQrStatusQueryVariables>(GetShiftQrStatusDocument, options);
      }
export function useGetShiftQrStatusLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetShiftQrStatusQuery, GetShiftQrStatusQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetShiftQrStatusQuery, GetShiftQrStatusQueryVariables>(GetShiftQrStatusDocument, options);
        }
// @ts-ignore
export function useGetShiftQrStatusSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<GetShiftQrStatusQuery, GetShiftQrStatusQueryVariables>): Apollo.UseSuspenseQueryResult<GetShiftQrStatusQuery, GetShiftQrStatusQueryVariables>;
export function useGetShiftQrStatusSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetShiftQrStatusQuery, GetShiftQrStatusQueryVariables>): Apollo.UseSuspenseQueryResult<GetShiftQrStatusQuery | undefined, GetShiftQrStatusQueryVariables>;
export function useGetShiftQrStatusSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetShiftQrStatusQuery, GetShiftQrStatusQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetShiftQrStatusQuery, GetShiftQrStatusQueryVariables>(GetShiftQrStatusDocument, options);
        }
export type GetShiftQrStatusQueryHookResult = ReturnType<typeof useGetShiftQrStatusQuery>;
export type GetShiftQrStatusLazyQueryHookResult = ReturnType<typeof useGetShiftQrStatusLazyQuery>;
export type GetShiftQrStatusSuspenseQueryHookResult = ReturnType<typeof useGetShiftQrStatusSuspenseQuery>;
export type GetShiftQrStatusQueryResult = Apollo.QueryResult<GetShiftQrStatusQuery, GetShiftQrStatusQueryVariables>;
export const GenerateShiftQrDocument = gql`
    mutation GenerateShiftQR($shiftId: Int!) {
  generateShiftQR(shiftId: $shiftId) {
    shiftId
    token
    opensAt
    expiresAt
    serverTime
  }
}
    `;
export type GenerateShiftQrMutationFn = Apollo.MutationFunction<GenerateShiftQrMutation, GenerateShiftQrMutationVariables>;

/**
 * __useGenerateShiftQrMutation__
 *
 * To run a mutation, you first call `useGenerateShiftQrMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useGenerateShiftQrMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [generateShiftQrMutation, { data, loading, error }] = useGenerateShiftQrMutation({
 *   variables: {
 *      shiftId: // value for 'shiftId'
 *   },
 * });
 */
export function useGenerateShiftQrMutation(baseOptions?: Apollo.MutationHookOptions<GenerateShiftQrMutation, GenerateShiftQrMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<GenerateShiftQrMutation, GenerateShiftQrMutationVariables>(GenerateShiftQrDocument, options);
      }
export type GenerateShiftQrMutationHookResult = ReturnType<typeof useGenerateShiftQrMutation>;
export type GenerateShiftQrMutationResult = Apollo.MutationResult<GenerateShiftQrMutation>;
export type GenerateShiftQrMutationOptions = Apollo.BaseMutationOptions<GenerateShiftQrMutation, GenerateShiftQrMutationVariables>;
export const CheckInWithQrDocument = gql`
    mutation CheckInWithQR($token: String!) {
  checkInWithQR(token: $token) {
    volunteerId
    shiftId
    status
    checkinTime
    shift {
      id
      eventId
      shiftName
      shiftDate
      startTime
      endTime
    }
  }
}
    `;
export type CheckInWithQrMutationFn = Apollo.MutationFunction<CheckInWithQrMutation, CheckInWithQrMutationVariables>;

/**
 * __useCheckInWithQrMutation__
 *
 * To run a mutation, you first call `useCheckInWithQrMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCheckInWithQrMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [checkInWithQrMutation, { data, loading, error }] = useCheckInWithQrMutation({
 *   variables: {
 *      token: // value for 'token'
 *   },
 * });
 */
export function useCheckInWithQrMutation(baseOptions?: Apollo.MutationHookOptions<CheckInWithQrMutation, CheckInWithQrMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<CheckInWithQrMutation, CheckInWithQrMutationVariables>(CheckInWithQrDocument, options);
      }
export type CheckInWithQrMutationHookResult = ReturnType<typeof useCheckInWithQrMutation>;
export type CheckInWithQrMutationResult = Apollo.MutationResult<CheckInWithQrMutation>;
export type CheckInWithQrMutationOptions = Apollo.BaseMutationOptions<CheckInWithQrMutation, CheckInWithQrMutationVariables>;
export const LoginDocument = gql`
    mutation Login($email: String!, $password: String!) {
  login(email: $email, password: $password) {
    token
  }
}
    `;
export type LoginMutationFn = Apollo.MutationFunction<LoginMutation, LoginMutationVariables>;

/**
 * __useLoginMutation__
 *
 * To run a mutation, you first call `useLoginMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useLoginMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [loginMutation, { data, loading, error }] = useLoginMutation({
 *   variables: {
 *      email: // value for 'email'
 *      password: // value for 'password'
 *   },
 * });
 */
export function useLoginMutation(baseOptions?: Apollo.MutationHookOptions<LoginMutation, LoginMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<LoginMutation, LoginMutationVariables>(LoginDocument, options);
      }
export type LoginMutationHookResult = ReturnType<typeof useLoginMutation>;
export type LoginMutationResult = Apollo.MutationResult<LoginMutation>;
export type LoginMutationOptions = Apollo.BaseMutationOptions<LoginMutation, LoginMutationVariables>;
export const AuthMeDocument = gql`
    query AuthMe {
  me {
    id
    email
    fullName
    role
  }
}
    `;

/**
 * __useAuthMeQuery__
 *
 * To run a query within a React component, call `useAuthMeQuery` and pass it any options that fit your needs.
 * When your component renders, `useAuthMeQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useAuthMeQuery({
 *   variables: {
 *   },
 * });
 */
export function useAuthMeQuery(baseOptions?: Apollo.QueryHookOptions<AuthMeQuery, AuthMeQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<AuthMeQuery, AuthMeQueryVariables>(AuthMeDocument, options);
      }
export function useAuthMeLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<AuthMeQuery, AuthMeQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<AuthMeQuery, AuthMeQueryVariables>(AuthMeDocument, options);
        }
// @ts-ignore
export function useAuthMeSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<AuthMeQuery, AuthMeQueryVariables>): Apollo.UseSuspenseQueryResult<AuthMeQuery, AuthMeQueryVariables>;
export function useAuthMeSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<AuthMeQuery, AuthMeQueryVariables>): Apollo.UseSuspenseQueryResult<AuthMeQuery | undefined, AuthMeQueryVariables>;
export function useAuthMeSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<AuthMeQuery, AuthMeQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<AuthMeQuery, AuthMeQueryVariables>(AuthMeDocument, options);
        }
export type AuthMeQueryHookResult = ReturnType<typeof useAuthMeQuery>;
export type AuthMeLazyQueryHookResult = ReturnType<typeof useAuthMeLazyQuery>;
export type AuthMeSuspenseQueryHookResult = ReturnType<typeof useAuthMeSuspenseQuery>;
export type AuthMeQueryResult = Apollo.QueryResult<AuthMeQuery, AuthMeQueryVariables>;
export const ForgotPasswordDocument = gql`
    mutation ForgotPassword($email: String!) {
  forgotPassword(email: $email)
}
    `;
export type ForgotPasswordMutationFn = Apollo.MutationFunction<ForgotPasswordMutation, ForgotPasswordMutationVariables>;

/**
 * __useForgotPasswordMutation__
 *
 * To run a mutation, you first call `useForgotPasswordMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useForgotPasswordMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [forgotPasswordMutation, { data, loading, error }] = useForgotPasswordMutation({
 *   variables: {
 *      email: // value for 'email'
 *   },
 * });
 */
export function useForgotPasswordMutation(baseOptions?: Apollo.MutationHookOptions<ForgotPasswordMutation, ForgotPasswordMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<ForgotPasswordMutation, ForgotPasswordMutationVariables>(ForgotPasswordDocument, options);
      }
export type ForgotPasswordMutationHookResult = ReturnType<typeof useForgotPasswordMutation>;
export type ForgotPasswordMutationResult = Apollo.MutationResult<ForgotPasswordMutation>;
export type ForgotPasswordMutationOptions = Apollo.BaseMutationOptions<ForgotPasswordMutation, ForgotPasswordMutationVariables>;
export const RegisterDocument = gql`
    mutation Register($email: String!, $password: String!, $fullName: String!, $role: UserRole!) {
  register(email: $email, password: $password, fullName: $fullName, role: $role) {
    id
    email
    fullName
    role
    isEmailVerified
  }
}
    `;
export type RegisterMutationFn = Apollo.MutationFunction<RegisterMutation, RegisterMutationVariables>;

/**
 * __useRegisterMutation__
 *
 * To run a mutation, you first call `useRegisterMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRegisterMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [registerMutation, { data, loading, error }] = useRegisterMutation({
 *   variables: {
 *      email: // value for 'email'
 *      password: // value for 'password'
 *      fullName: // value for 'fullName'
 *      role: // value for 'role'
 *   },
 * });
 */
export function useRegisterMutation(baseOptions?: Apollo.MutationHookOptions<RegisterMutation, RegisterMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<RegisterMutation, RegisterMutationVariables>(RegisterDocument, options);
      }
export type RegisterMutationHookResult = ReturnType<typeof useRegisterMutation>;
export type RegisterMutationResult = Apollo.MutationResult<RegisterMutation>;
export type RegisterMutationOptions = Apollo.BaseMutationOptions<RegisterMutation, RegisterMutationVariables>;
export const VerifyEmailDocument = gql`
    mutation VerifyEmail($token: String!) {
  verifyEmail(token: $token)
}
    `;
export type VerifyEmailMutationFn = Apollo.MutationFunction<VerifyEmailMutation, VerifyEmailMutationVariables>;

/**
 * __useVerifyEmailMutation__
 *
 * To run a mutation, you first call `useVerifyEmailMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useVerifyEmailMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [verifyEmailMutation, { data, loading, error }] = useVerifyEmailMutation({
 *   variables: {
 *      token: // value for 'token'
 *   },
 * });
 */
export function useVerifyEmailMutation(baseOptions?: Apollo.MutationHookOptions<VerifyEmailMutation, VerifyEmailMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<VerifyEmailMutation, VerifyEmailMutationVariables>(VerifyEmailDocument, options);
      }
export type VerifyEmailMutationHookResult = ReturnType<typeof useVerifyEmailMutation>;
export type VerifyEmailMutationResult = Apollo.MutationResult<VerifyEmailMutation>;
export type VerifyEmailMutationOptions = Apollo.BaseMutationOptions<VerifyEmailMutation, VerifyEmailMutationVariables>;
export const ResetPasswordDocument = gql`
    mutation ResetPassword($token: String!, $newPassword: String!) {
  resetPassword(token: $token, newPassword: $newPassword)
}
    `;
export type ResetPasswordMutationFn = Apollo.MutationFunction<ResetPasswordMutation, ResetPasswordMutationVariables>;

/**
 * __useResetPasswordMutation__
 *
 * To run a mutation, you first call `useResetPasswordMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useResetPasswordMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [resetPasswordMutation, { data, loading, error }] = useResetPasswordMutation({
 *   variables: {
 *      token: // value for 'token'
 *      newPassword: // value for 'newPassword'
 *   },
 * });
 */
export function useResetPasswordMutation(baseOptions?: Apollo.MutationHookOptions<ResetPasswordMutation, ResetPasswordMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<ResetPasswordMutation, ResetPasswordMutationVariables>(ResetPasswordDocument, options);
      }
export type ResetPasswordMutationHookResult = ReturnType<typeof useResetPasswordMutation>;
export type ResetPasswordMutationResult = Apollo.MutationResult<ResetPasswordMutation>;
export type ResetPasswordMutationOptions = Apollo.BaseMutationOptions<ResetPasswordMutation, ResetPasswordMutationVariables>;
export const GetEventsDocument = gql`
    query GetEvents {
  events {
    id
    title
    status
    location
    startDate
    endDate
    category {
      id
      categoryName
    }
  }
}
    `;

/**
 * __useGetEventsQuery__
 *
 * To run a query within a React component, call `useGetEventsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetEventsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetEventsQuery({
 *   variables: {
 *   },
 * });
 */
export function useGetEventsQuery(baseOptions?: Apollo.QueryHookOptions<GetEventsQuery, GetEventsQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetEventsQuery, GetEventsQueryVariables>(GetEventsDocument, options);
      }
export function useGetEventsLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetEventsQuery, GetEventsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetEventsQuery, GetEventsQueryVariables>(GetEventsDocument, options);
        }
// @ts-ignore
export function useGetEventsSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<GetEventsQuery, GetEventsQueryVariables>): Apollo.UseSuspenseQueryResult<GetEventsQuery, GetEventsQueryVariables>;
export function useGetEventsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetEventsQuery, GetEventsQueryVariables>): Apollo.UseSuspenseQueryResult<GetEventsQuery | undefined, GetEventsQueryVariables>;
export function useGetEventsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetEventsQuery, GetEventsQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetEventsQuery, GetEventsQueryVariables>(GetEventsDocument, options);
        }
export type GetEventsQueryHookResult = ReturnType<typeof useGetEventsQuery>;
export type GetEventsLazyQueryHookResult = ReturnType<typeof useGetEventsLazyQuery>;
export type GetEventsSuspenseQueryHookResult = ReturnType<typeof useGetEventsSuspenseQuery>;
export type GetEventsQueryResult = Apollo.QueryResult<GetEventsQuery, GetEventsQueryVariables>;
export const SearchEventsDocument = gql`
    query SearchEvents($filter: EventFilter, $page: PageInput, $sort: EventSort) {
  searchEvents(filter: $filter, page: $page, sort: $sort) {
    items {
      id
      coordinatorId
      categoryId
      title
      description
      location
      address
      startDate
      endDate
      status
      category {
        id
        categoryName
      }
    }
    totalCount
    page
    limit
    hasMore
  }
}
    `;

/**
 * __useSearchEventsQuery__
 *
 * To run a query within a React component, call `useSearchEventsQuery` and pass it any options that fit your needs.
 * When your component renders, `useSearchEventsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSearchEventsQuery({
 *   variables: {
 *      filter: // value for 'filter'
 *      page: // value for 'page'
 *      sort: // value for 'sort'
 *   },
 * });
 */
export function useSearchEventsQuery(baseOptions?: Apollo.QueryHookOptions<SearchEventsQuery, SearchEventsQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<SearchEventsQuery, SearchEventsQueryVariables>(SearchEventsDocument, options);
      }
export function useSearchEventsLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<SearchEventsQuery, SearchEventsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<SearchEventsQuery, SearchEventsQueryVariables>(SearchEventsDocument, options);
        }
// @ts-ignore
export function useSearchEventsSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<SearchEventsQuery, SearchEventsQueryVariables>): Apollo.UseSuspenseQueryResult<SearchEventsQuery, SearchEventsQueryVariables>;
export function useSearchEventsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<SearchEventsQuery, SearchEventsQueryVariables>): Apollo.UseSuspenseQueryResult<SearchEventsQuery | undefined, SearchEventsQueryVariables>;
export function useSearchEventsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<SearchEventsQuery, SearchEventsQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<SearchEventsQuery, SearchEventsQueryVariables>(SearchEventsDocument, options);
        }
export type SearchEventsQueryHookResult = ReturnType<typeof useSearchEventsQuery>;
export type SearchEventsLazyQueryHookResult = ReturnType<typeof useSearchEventsLazyQuery>;
export type SearchEventsSuspenseQueryHookResult = ReturnType<typeof useSearchEventsSuspenseQuery>;
export type SearchEventsQueryResult = Apollo.QueryResult<SearchEventsQuery, SearchEventsQueryVariables>;
export const GetEventDocument = gql`
    query GetEvent($id: Int!) {
  event(id: $id) {
    id
    coordinatorId
    categoryId
    title
    description
    location
    address
    startDate
    endDate
    status
    category {
      id
      categoryName
    }
  }
}
    `;

/**
 * __useGetEventQuery__
 *
 * To run a query within a React component, call `useGetEventQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetEventQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetEventQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useGetEventQuery(baseOptions: Apollo.QueryHookOptions<GetEventQuery, GetEventQueryVariables> & ({ variables: GetEventQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetEventQuery, GetEventQueryVariables>(GetEventDocument, options);
      }
export function useGetEventLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetEventQuery, GetEventQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetEventQuery, GetEventQueryVariables>(GetEventDocument, options);
        }
// @ts-ignore
export function useGetEventSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<GetEventQuery, GetEventQueryVariables>): Apollo.UseSuspenseQueryResult<GetEventQuery, GetEventQueryVariables>;
export function useGetEventSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetEventQuery, GetEventQueryVariables>): Apollo.UseSuspenseQueryResult<GetEventQuery | undefined, GetEventQueryVariables>;
export function useGetEventSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetEventQuery, GetEventQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetEventQuery, GetEventQueryVariables>(GetEventDocument, options);
        }
export type GetEventQueryHookResult = ReturnType<typeof useGetEventQuery>;
export type GetEventLazyQueryHookResult = ReturnType<typeof useGetEventLazyQuery>;
export type GetEventSuspenseQueryHookResult = ReturnType<typeof useGetEventSuspenseQuery>;
export type GetEventQueryResult = Apollo.QueryResult<GetEventQuery, GetEventQueryVariables>;
export const GetEventCategoriesDocument = gql`
    query GetEventCategories {
  eventCategories {
    id
    categoryName
  }
}
    `;

/**
 * __useGetEventCategoriesQuery__
 *
 * To run a query within a React component, call `useGetEventCategoriesQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetEventCategoriesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetEventCategoriesQuery({
 *   variables: {
 *   },
 * });
 */
export function useGetEventCategoriesQuery(baseOptions?: Apollo.QueryHookOptions<GetEventCategoriesQuery, GetEventCategoriesQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetEventCategoriesQuery, GetEventCategoriesQueryVariables>(GetEventCategoriesDocument, options);
      }
export function useGetEventCategoriesLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetEventCategoriesQuery, GetEventCategoriesQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetEventCategoriesQuery, GetEventCategoriesQueryVariables>(GetEventCategoriesDocument, options);
        }
// @ts-ignore
export function useGetEventCategoriesSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<GetEventCategoriesQuery, GetEventCategoriesQueryVariables>): Apollo.UseSuspenseQueryResult<GetEventCategoriesQuery, GetEventCategoriesQueryVariables>;
export function useGetEventCategoriesSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetEventCategoriesQuery, GetEventCategoriesQueryVariables>): Apollo.UseSuspenseQueryResult<GetEventCategoriesQuery | undefined, GetEventCategoriesQueryVariables>;
export function useGetEventCategoriesSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetEventCategoriesQuery, GetEventCategoriesQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetEventCategoriesQuery, GetEventCategoriesQueryVariables>(GetEventCategoriesDocument, options);
        }
export type GetEventCategoriesQueryHookResult = ReturnType<typeof useGetEventCategoriesQuery>;
export type GetEventCategoriesLazyQueryHookResult = ReturnType<typeof useGetEventCategoriesLazyQuery>;
export type GetEventCategoriesSuspenseQueryHookResult = ReturnType<typeof useGetEventCategoriesSuspenseQuery>;
export type GetEventCategoriesQueryResult = Apollo.QueryResult<GetEventCategoriesQuery, GetEventCategoriesQueryVariables>;
export const GetCurrentUserDocument = gql`
    query GetCurrentUser {
  me {
    id
    role
  }
}
    `;

/**
 * __useGetCurrentUserQuery__
 *
 * To run a query within a React component, call `useGetCurrentUserQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetCurrentUserQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetCurrentUserQuery({
 *   variables: {
 *   },
 * });
 */
export function useGetCurrentUserQuery(baseOptions?: Apollo.QueryHookOptions<GetCurrentUserQuery, GetCurrentUserQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetCurrentUserQuery, GetCurrentUserQueryVariables>(GetCurrentUserDocument, options);
      }
export function useGetCurrentUserLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetCurrentUserQuery, GetCurrentUserQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetCurrentUserQuery, GetCurrentUserQueryVariables>(GetCurrentUserDocument, options);
        }
// @ts-ignore
export function useGetCurrentUserSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<GetCurrentUserQuery, GetCurrentUserQueryVariables>): Apollo.UseSuspenseQueryResult<GetCurrentUserQuery, GetCurrentUserQueryVariables>;
export function useGetCurrentUserSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetCurrentUserQuery, GetCurrentUserQueryVariables>): Apollo.UseSuspenseQueryResult<GetCurrentUserQuery | undefined, GetCurrentUserQueryVariables>;
export function useGetCurrentUserSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetCurrentUserQuery, GetCurrentUserQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetCurrentUserQuery, GetCurrentUserQueryVariables>(GetCurrentUserDocument, options);
        }
export type GetCurrentUserQueryHookResult = ReturnType<typeof useGetCurrentUserQuery>;
export type GetCurrentUserLazyQueryHookResult = ReturnType<typeof useGetCurrentUserLazyQuery>;
export type GetCurrentUserSuspenseQueryHookResult = ReturnType<typeof useGetCurrentUserSuspenseQuery>;
export type GetCurrentUserQueryResult = Apollo.QueryResult<GetCurrentUserQuery, GetCurrentUserQueryVariables>;
export const CreateEventDocument = gql`
    mutation CreateEvent($input: CreateEventInput!) {
  createEvent(input: $input) {
    id
    coordinatorId
    categoryId
    title
    description
    location
    address
    startDate
    endDate
    status
    category {
      id
      categoryName
    }
  }
}
    `;
export type CreateEventMutationFn = Apollo.MutationFunction<CreateEventMutation, CreateEventMutationVariables>;

/**
 * __useCreateEventMutation__
 *
 * To run a mutation, you first call `useCreateEventMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateEventMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createEventMutation, { data, loading, error }] = useCreateEventMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCreateEventMutation(baseOptions?: Apollo.MutationHookOptions<CreateEventMutation, CreateEventMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<CreateEventMutation, CreateEventMutationVariables>(CreateEventDocument, options);
      }
export type CreateEventMutationHookResult = ReturnType<typeof useCreateEventMutation>;
export type CreateEventMutationResult = Apollo.MutationResult<CreateEventMutation>;
export type CreateEventMutationOptions = Apollo.BaseMutationOptions<CreateEventMutation, CreateEventMutationVariables>;
export const UpdateEventDocument = gql`
    mutation UpdateEvent($id: Int!, $input: UpdateEventInput!) {
  updateEvent(id: $id, input: $input) {
    id
    coordinatorId
    categoryId
    title
    description
    location
    address
    startDate
    endDate
    status
    category {
      id
      categoryName
    }
  }
}
    `;
export type UpdateEventMutationFn = Apollo.MutationFunction<UpdateEventMutation, UpdateEventMutationVariables>;

/**
 * __useUpdateEventMutation__
 *
 * To run a mutation, you first call `useUpdateEventMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateEventMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateEventMutation, { data, loading, error }] = useUpdateEventMutation({
 *   variables: {
 *      id: // value for 'id'
 *      input: // value for 'input'
 *   },
 * });
 */
export function useUpdateEventMutation(baseOptions?: Apollo.MutationHookOptions<UpdateEventMutation, UpdateEventMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<UpdateEventMutation, UpdateEventMutationVariables>(UpdateEventDocument, options);
      }
export type UpdateEventMutationHookResult = ReturnType<typeof useUpdateEventMutation>;
export type UpdateEventMutationResult = Apollo.MutationResult<UpdateEventMutation>;
export type UpdateEventMutationOptions = Apollo.BaseMutationOptions<UpdateEventMutation, UpdateEventMutationVariables>;
export const DeleteEventDocument = gql`
    mutation DeleteEvent($id: Int!) {
  deleteEvent(id: $id)
}
    `;
export type DeleteEventMutationFn = Apollo.MutationFunction<DeleteEventMutation, DeleteEventMutationVariables>;

/**
 * __useDeleteEventMutation__
 *
 * To run a mutation, you first call `useDeleteEventMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteEventMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteEventMutation, { data, loading, error }] = useDeleteEventMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useDeleteEventMutation(baseOptions?: Apollo.MutationHookOptions<DeleteEventMutation, DeleteEventMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<DeleteEventMutation, DeleteEventMutationVariables>(DeleteEventDocument, options);
      }
export type DeleteEventMutationHookResult = ReturnType<typeof useDeleteEventMutation>;
export type DeleteEventMutationResult = Apollo.MutationResult<DeleteEventMutation>;
export type DeleteEventMutationOptions = Apollo.BaseMutationOptions<DeleteEventMutation, DeleteEventMutationVariables>;
export const GetDashboardOverviewDocument = gql`
    query GetDashboardOverview($input: DashboardDateRangeInput!, $upcomingLimit: Int! = 5) {
  dashboardOverview(input: $input) {
    summary {
      totalEvents
      totalVolunteers
      totalShifts
      attendanceRate
    }
    trends {
      events {
        ...DashboardTrendFields
      }
      volunteers {
        ...DashboardTrendFields
      }
      shifts {
        ...DashboardTrendFields
      }
      attendanceRate {
        ...DashboardTrendFields
      }
    }
    eventAnalytics {
      statusDistribution {
        status
        count
      }
      categoryDistribution {
        categoryId
        categoryName
        count
      }
    }
    upcomingEvents(limit: $upcomingLimit) {
      eventId
      title
      categoryName
      location
      address
      startDate
      endDate
      status
      totalShifts
      totalQuota
      assignedCount
      staffingRate
    }
  }
}
    ${DashboardTrendFieldsFragmentDoc}`;

/**
 * __useGetDashboardOverviewQuery__
 *
 * To run a query within a React component, call `useGetDashboardOverviewQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetDashboardOverviewQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetDashboardOverviewQuery({
 *   variables: {
 *      input: // value for 'input'
 *      upcomingLimit: // value for 'upcomingLimit'
 *   },
 * });
 */
export function useGetDashboardOverviewQuery(baseOptions: Apollo.QueryHookOptions<GetDashboardOverviewQuery, GetDashboardOverviewQueryVariables> & ({ variables: GetDashboardOverviewQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetDashboardOverviewQuery, GetDashboardOverviewQueryVariables>(GetDashboardOverviewDocument, options);
      }
export function useGetDashboardOverviewLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetDashboardOverviewQuery, GetDashboardOverviewQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetDashboardOverviewQuery, GetDashboardOverviewQueryVariables>(GetDashboardOverviewDocument, options);
        }
// @ts-ignore
export function useGetDashboardOverviewSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<GetDashboardOverviewQuery, GetDashboardOverviewQueryVariables>): Apollo.UseSuspenseQueryResult<GetDashboardOverviewQuery, GetDashboardOverviewQueryVariables>;
export function useGetDashboardOverviewSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetDashboardOverviewQuery, GetDashboardOverviewQueryVariables>): Apollo.UseSuspenseQueryResult<GetDashboardOverviewQuery | undefined, GetDashboardOverviewQueryVariables>;
export function useGetDashboardOverviewSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetDashboardOverviewQuery, GetDashboardOverviewQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetDashboardOverviewQuery, GetDashboardOverviewQueryVariables>(GetDashboardOverviewDocument, options);
        }
export type GetDashboardOverviewQueryHookResult = ReturnType<typeof useGetDashboardOverviewQuery>;
export type GetDashboardOverviewLazyQueryHookResult = ReturnType<typeof useGetDashboardOverviewLazyQuery>;
export type GetDashboardOverviewSuspenseQueryHookResult = ReturnType<typeof useGetDashboardOverviewSuspenseQuery>;
export type GetDashboardOverviewQueryResult = Apollo.QueryResult<GetDashboardOverviewQuery, GetDashboardOverviewQueryVariables>;
export const GetDashboardVolunteersDocument = gql`
    query GetDashboardVolunteers($input: DashboardDateRangeInput!) {
  dashboardVolunteers(input: $input) {
    summary {
      totalVolunteers
      assignedVolunteers
      attendedVolunteers
    }
    trends {
      newVolunteers {
        ...DashboardTrendFields
      }
      assignedVolunteers {
        ...DashboardTrendFields
      }
      attendedVolunteers {
        ...DashboardTrendFields
      }
    }
    availability {
      status
      count
    }
    skillsDistribution {
      skillId
      skillName
      count
    }
  }
}
    ${DashboardTrendFieldsFragmentDoc}`;

/**
 * __useGetDashboardVolunteersQuery__
 *
 * To run a query within a React component, call `useGetDashboardVolunteersQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetDashboardVolunteersQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetDashboardVolunteersQuery({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useGetDashboardVolunteersQuery(baseOptions: Apollo.QueryHookOptions<GetDashboardVolunteersQuery, GetDashboardVolunteersQueryVariables> & ({ variables: GetDashboardVolunteersQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetDashboardVolunteersQuery, GetDashboardVolunteersQueryVariables>(GetDashboardVolunteersDocument, options);
      }
export function useGetDashboardVolunteersLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetDashboardVolunteersQuery, GetDashboardVolunteersQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetDashboardVolunteersQuery, GetDashboardVolunteersQueryVariables>(GetDashboardVolunteersDocument, options);
        }
// @ts-ignore
export function useGetDashboardVolunteersSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<GetDashboardVolunteersQuery, GetDashboardVolunteersQueryVariables>): Apollo.UseSuspenseQueryResult<GetDashboardVolunteersQuery, GetDashboardVolunteersQueryVariables>;
export function useGetDashboardVolunteersSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetDashboardVolunteersQuery, GetDashboardVolunteersQueryVariables>): Apollo.UseSuspenseQueryResult<GetDashboardVolunteersQuery | undefined, GetDashboardVolunteersQueryVariables>;
export function useGetDashboardVolunteersSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetDashboardVolunteersQuery, GetDashboardVolunteersQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetDashboardVolunteersQuery, GetDashboardVolunteersQueryVariables>(GetDashboardVolunteersDocument, options);
        }
export type GetDashboardVolunteersQueryHookResult = ReturnType<typeof useGetDashboardVolunteersQuery>;
export type GetDashboardVolunteersLazyQueryHookResult = ReturnType<typeof useGetDashboardVolunteersLazyQuery>;
export type GetDashboardVolunteersSuspenseQueryHookResult = ReturnType<typeof useGetDashboardVolunteersSuspenseQuery>;
export type GetDashboardVolunteersQueryResult = Apollo.QueryResult<GetDashboardVolunteersQuery, GetDashboardVolunteersQueryVariables>;
export const GetVolunteerRankingDocument = gql`
    query GetVolunteerRanking($input: DashboardRankingInput!) {
  volunteerRanking(input: $input) {
    topThree {
      ...DashboardRankingFields
    }
    items {
      ...DashboardRankingFields
    }
    totalCount
    totalPages
    page
    pageSize
  }
}
    ${DashboardRankingFieldsFragmentDoc}`;

/**
 * __useGetVolunteerRankingQuery__
 *
 * To run a query within a React component, call `useGetVolunteerRankingQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetVolunteerRankingQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetVolunteerRankingQuery({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useGetVolunteerRankingQuery(baseOptions: Apollo.QueryHookOptions<GetVolunteerRankingQuery, GetVolunteerRankingQueryVariables> & ({ variables: GetVolunteerRankingQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetVolunteerRankingQuery, GetVolunteerRankingQueryVariables>(GetVolunteerRankingDocument, options);
      }
export function useGetVolunteerRankingLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetVolunteerRankingQuery, GetVolunteerRankingQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetVolunteerRankingQuery, GetVolunteerRankingQueryVariables>(GetVolunteerRankingDocument, options);
        }
// @ts-ignore
export function useGetVolunteerRankingSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<GetVolunteerRankingQuery, GetVolunteerRankingQueryVariables>): Apollo.UseSuspenseQueryResult<GetVolunteerRankingQuery, GetVolunteerRankingQueryVariables>;
export function useGetVolunteerRankingSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetVolunteerRankingQuery, GetVolunteerRankingQueryVariables>): Apollo.UseSuspenseQueryResult<GetVolunteerRankingQuery | undefined, GetVolunteerRankingQueryVariables>;
export function useGetVolunteerRankingSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetVolunteerRankingQuery, GetVolunteerRankingQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetVolunteerRankingQuery, GetVolunteerRankingQueryVariables>(GetVolunteerRankingDocument, options);
        }
export type GetVolunteerRankingQueryHookResult = ReturnType<typeof useGetVolunteerRankingQuery>;
export type GetVolunteerRankingLazyQueryHookResult = ReturnType<typeof useGetVolunteerRankingLazyQuery>;
export type GetVolunteerRankingSuspenseQueryHookResult = ReturnType<typeof useGetVolunteerRankingSuspenseQuery>;
export type GetVolunteerRankingQueryResult = Apollo.QueryResult<GetVolunteerRankingQuery, GetVolunteerRankingQueryVariables>;
export const GetDashboardOperationsDocument = gql`
    query GetDashboardOperations($input: DashboardDateRangeInput!, $attentionLimit: Int! = 5) {
  dashboardOperations(input: $input) {
    summary {
      totalShifts
      upcomingShifts
      understaffedShifts
    }
    trends {
      totalShifts {
        ...DashboardTrendFields
      }
      upcomingShifts {
        ...DashboardTrendFields
      }
      understaffedShifts {
        ...DashboardTrendFields
      }
    }
    weeklyActivityHeatmap {
      dayOfWeek
      timeSlot
      count
    }
    attentionRequired(limit: $attentionLimit) {
      totalCount
      items {
        shiftId
        eventId
        eventTitle
        shiftName
        shiftDate
        startTime
        endTime
        quota
        assignedCount
        missingCount
        staffingRate
      }
    }
  }
}
    ${DashboardTrendFieldsFragmentDoc}`;

/**
 * __useGetDashboardOperationsQuery__
 *
 * To run a query within a React component, call `useGetDashboardOperationsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetDashboardOperationsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetDashboardOperationsQuery({
 *   variables: {
 *      input: // value for 'input'
 *      attentionLimit: // value for 'attentionLimit'
 *   },
 * });
 */
export function useGetDashboardOperationsQuery(baseOptions: Apollo.QueryHookOptions<GetDashboardOperationsQuery, GetDashboardOperationsQueryVariables> & ({ variables: GetDashboardOperationsQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetDashboardOperationsQuery, GetDashboardOperationsQueryVariables>(GetDashboardOperationsDocument, options);
      }
export function useGetDashboardOperationsLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetDashboardOperationsQuery, GetDashboardOperationsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetDashboardOperationsQuery, GetDashboardOperationsQueryVariables>(GetDashboardOperationsDocument, options);
        }
// @ts-ignore
export function useGetDashboardOperationsSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<GetDashboardOperationsQuery, GetDashboardOperationsQueryVariables>): Apollo.UseSuspenseQueryResult<GetDashboardOperationsQuery, GetDashboardOperationsQueryVariables>;
export function useGetDashboardOperationsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetDashboardOperationsQuery, GetDashboardOperationsQueryVariables>): Apollo.UseSuspenseQueryResult<GetDashboardOperationsQuery | undefined, GetDashboardOperationsQueryVariables>;
export function useGetDashboardOperationsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetDashboardOperationsQuery, GetDashboardOperationsQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetDashboardOperationsQuery, GetDashboardOperationsQueryVariables>(GetDashboardOperationsDocument, options);
        }
export type GetDashboardOperationsQueryHookResult = ReturnType<typeof useGetDashboardOperationsQuery>;
export type GetDashboardOperationsLazyQueryHookResult = ReturnType<typeof useGetDashboardOperationsLazyQuery>;
export type GetDashboardOperationsSuspenseQueryHookResult = ReturnType<typeof useGetDashboardOperationsSuspenseQuery>;
export type GetDashboardOperationsQueryResult = Apollo.QueryResult<GetDashboardOperationsQuery, GetDashboardOperationsQueryVariables>;
export const HealthDocument = gql`
    query Health {
  health {
    status
  }
}
    `;

/**
 * __useHealthQuery__
 *
 * To run a query within a React component, call `useHealthQuery` and pass it any options that fit your needs.
 * When your component renders, `useHealthQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useHealthQuery({
 *   variables: {
 *   },
 * });
 */
export function useHealthQuery(baseOptions?: Apollo.QueryHookOptions<HealthQuery, HealthQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<HealthQuery, HealthQueryVariables>(HealthDocument, options);
      }
export function useHealthLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<HealthQuery, HealthQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<HealthQuery, HealthQueryVariables>(HealthDocument, options);
        }
// @ts-ignore
export function useHealthSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<HealthQuery, HealthQueryVariables>): Apollo.UseSuspenseQueryResult<HealthQuery, HealthQueryVariables>;
export function useHealthSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<HealthQuery, HealthQueryVariables>): Apollo.UseSuspenseQueryResult<HealthQuery | undefined, HealthQueryVariables>;
export function useHealthSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<HealthQuery, HealthQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<HealthQuery, HealthQueryVariables>(HealthDocument, options);
        }
export type HealthQueryHookResult = ReturnType<typeof useHealthQuery>;
export type HealthLazyQueryHookResult = ReturnType<typeof useHealthLazyQuery>;
export type HealthSuspenseQueryHookResult = ReturnType<typeof useHealthSuspenseQuery>;
export type HealthQueryResult = Apollo.QueryResult<HealthQuery, HealthQueryVariables>;
export const MeProfileDocument = gql`
    query MeProfile {
  meProfile {
    id
    fullName
    email
    phone
    role
    skills {
      id
      name
    }
  }
}
    `;

/**
 * __useMeProfileQuery__
 *
 * To run a query within a React component, call `useMeProfileQuery` and pass it any options that fit your needs.
 * When your component renders, `useMeProfileQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useMeProfileQuery({
 *   variables: {
 *   },
 * });
 */
export function useMeProfileQuery(baseOptions?: Apollo.QueryHookOptions<MeProfileQuery, MeProfileQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<MeProfileQuery, MeProfileQueryVariables>(MeProfileDocument, options);
      }
export function useMeProfileLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<MeProfileQuery, MeProfileQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<MeProfileQuery, MeProfileQueryVariables>(MeProfileDocument, options);
        }
// @ts-ignore
export function useMeProfileSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<MeProfileQuery, MeProfileQueryVariables>): Apollo.UseSuspenseQueryResult<MeProfileQuery, MeProfileQueryVariables>;
export function useMeProfileSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<MeProfileQuery, MeProfileQueryVariables>): Apollo.UseSuspenseQueryResult<MeProfileQuery | undefined, MeProfileQueryVariables>;
export function useMeProfileSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<MeProfileQuery, MeProfileQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<MeProfileQuery, MeProfileQueryVariables>(MeProfileDocument, options);
        }
export type MeProfileQueryHookResult = ReturnType<typeof useMeProfileQuery>;
export type MeProfileLazyQueryHookResult = ReturnType<typeof useMeProfileLazyQuery>;
export type MeProfileSuspenseQueryHookResult = ReturnType<typeof useMeProfileSuspenseQuery>;
export type MeProfileQueryResult = Apollo.QueryResult<MeProfileQuery, MeProfileQueryVariables>;
export const UpdateUserProfileDocument = gql`
    mutation UpdateUserProfile($input: UpdateUserProfileInput!) {
  updateUserProfile(input: $input) {
    id
    fullName
    email
    phone
    role
    skills {
      id
      name
    }
  }
}
    `;
export type UpdateUserProfileMutationFn = Apollo.MutationFunction<UpdateUserProfileMutation, UpdateUserProfileMutationVariables>;

/**
 * __useUpdateUserProfileMutation__
 *
 * To run a mutation, you first call `useUpdateUserProfileMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateUserProfileMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateUserProfileMutation, { data, loading, error }] = useUpdateUserProfileMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useUpdateUserProfileMutation(baseOptions?: Apollo.MutationHookOptions<UpdateUserProfileMutation, UpdateUserProfileMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<UpdateUserProfileMutation, UpdateUserProfileMutationVariables>(UpdateUserProfileDocument, options);
      }
export type UpdateUserProfileMutationHookResult = ReturnType<typeof useUpdateUserProfileMutation>;
export type UpdateUserProfileMutationResult = Apollo.MutationResult<UpdateUserProfileMutation>;
export type UpdateUserProfileMutationOptions = Apollo.BaseMutationOptions<UpdateUserProfileMutation, UpdateUserProfileMutationVariables>;
export const PlanEventScheduleDocument = gql`
    query PlanEventSchedule($eventId: Int!) {
  planEventSchedule(eventId: $eventId) {
    metrics {
      shiftsConsidered
      assigned
      openSlots
      flaggedAssignments
      openIssues
      suggestions
    }
    shifts {
      shiftId
      shiftName
      shiftDate
      startTime
      endTime
      requiredSkills
      expRequired
      quota
      assigned
      openSlots
      activeAssigned
      issues {
        type
        detail
        resolvedBySuggestions
        unresolvedReason
      }
      suggestions {
        volunteerId
        volunteerName
        waitlistedAt
        fixes
      }
      warnings {
        volunteerId
        volunteerName
        inactive
        hasTimeConflict
      }
    }
  }
}
    `;

/**
 * __usePlanEventScheduleQuery__
 *
 * To run a query within a React component, call `usePlanEventScheduleQuery` and pass it any options that fit your needs.
 * When your component renders, `usePlanEventScheduleQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = usePlanEventScheduleQuery({
 *   variables: {
 *      eventId: // value for 'eventId'
 *   },
 * });
 */
export function usePlanEventScheduleQuery(baseOptions: Apollo.QueryHookOptions<PlanEventScheduleQuery, PlanEventScheduleQueryVariables> & ({ variables: PlanEventScheduleQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<PlanEventScheduleQuery, PlanEventScheduleQueryVariables>(PlanEventScheduleDocument, options);
      }
export function usePlanEventScheduleLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<PlanEventScheduleQuery, PlanEventScheduleQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<PlanEventScheduleQuery, PlanEventScheduleQueryVariables>(PlanEventScheduleDocument, options);
        }
// @ts-ignore
export function usePlanEventScheduleSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<PlanEventScheduleQuery, PlanEventScheduleQueryVariables>): Apollo.UseSuspenseQueryResult<PlanEventScheduleQuery, PlanEventScheduleQueryVariables>;
export function usePlanEventScheduleSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<PlanEventScheduleQuery, PlanEventScheduleQueryVariables>): Apollo.UseSuspenseQueryResult<PlanEventScheduleQuery | undefined, PlanEventScheduleQueryVariables>;
export function usePlanEventScheduleSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<PlanEventScheduleQuery, PlanEventScheduleQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<PlanEventScheduleQuery, PlanEventScheduleQueryVariables>(PlanEventScheduleDocument, options);
        }
export type PlanEventScheduleQueryHookResult = ReturnType<typeof usePlanEventScheduleQuery>;
export type PlanEventScheduleLazyQueryHookResult = ReturnType<typeof usePlanEventScheduleLazyQuery>;
export type PlanEventScheduleSuspenseQueryHookResult = ReturnType<typeof usePlanEventScheduleSuspenseQuery>;
export type PlanEventScheduleQueryResult = Apollo.QueryResult<PlanEventScheduleQuery, PlanEventScheduleQueryVariables>;
export const GetSchedulesDocument = gql`
    query GetSchedules($shiftId: Int, $volunteerId: Int, $isAssigned: Boolean) {
  schedules(shiftId: $shiftId, volunteerId: $volunteerId, isAssigned: $isAssigned) {
    volunteerId
    shiftId
    isAssigned
    state
    notes
    createdAt
    updatedAt
    volunteer {
      id
      email
      fullName
      role
      isEmailVerified
    }
    shift {
      id
      eventId
      shiftName
      shiftDate
      startTime
      endTime
      quota
    }
  }
}
    `;

/**
 * __useGetSchedulesQuery__
 *
 * To run a query within a React component, call `useGetSchedulesQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetSchedulesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetSchedulesQuery({
 *   variables: {
 *      shiftId: // value for 'shiftId'
 *      volunteerId: // value for 'volunteerId'
 *      isAssigned: // value for 'isAssigned'
 *   },
 * });
 */
export function useGetSchedulesQuery(baseOptions?: Apollo.QueryHookOptions<GetSchedulesQuery, GetSchedulesQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetSchedulesQuery, GetSchedulesQueryVariables>(GetSchedulesDocument, options);
      }
export function useGetSchedulesLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetSchedulesQuery, GetSchedulesQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetSchedulesQuery, GetSchedulesQueryVariables>(GetSchedulesDocument, options);
        }
// @ts-ignore
export function useGetSchedulesSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<GetSchedulesQuery, GetSchedulesQueryVariables>): Apollo.UseSuspenseQueryResult<GetSchedulesQuery, GetSchedulesQueryVariables>;
export function useGetSchedulesSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetSchedulesQuery, GetSchedulesQueryVariables>): Apollo.UseSuspenseQueryResult<GetSchedulesQuery | undefined, GetSchedulesQueryVariables>;
export function useGetSchedulesSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetSchedulesQuery, GetSchedulesQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetSchedulesQuery, GetSchedulesQueryVariables>(GetSchedulesDocument, options);
        }
export type GetSchedulesQueryHookResult = ReturnType<typeof useGetSchedulesQuery>;
export type GetSchedulesLazyQueryHookResult = ReturnType<typeof useGetSchedulesLazyQuery>;
export type GetSchedulesSuspenseQueryHookResult = ReturnType<typeof useGetSchedulesSuspenseQuery>;
export type GetSchedulesQueryResult = Apollo.QueryResult<GetSchedulesQuery, GetSchedulesQueryVariables>;
export const GetMySchedulesDocument = gql`
    query GetMySchedules {
  mySchedules {
    volunteerId
    shiftId
    isAssigned
    state
    notes
    createdAt
    updatedAt
    volunteer {
      id
      email
      fullName
      role
      isEmailVerified
    }
    shift {
      id
      eventId
      shiftName
      shiftDate
      startTime
      endTime
      quota
    }
  }
}
    `;

/**
 * __useGetMySchedulesQuery__
 *
 * To run a query within a React component, call `useGetMySchedulesQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetMySchedulesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetMySchedulesQuery({
 *   variables: {
 *   },
 * });
 */
export function useGetMySchedulesQuery(baseOptions?: Apollo.QueryHookOptions<GetMySchedulesQuery, GetMySchedulesQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetMySchedulesQuery, GetMySchedulesQueryVariables>(GetMySchedulesDocument, options);
      }
export function useGetMySchedulesLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetMySchedulesQuery, GetMySchedulesQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetMySchedulesQuery, GetMySchedulesQueryVariables>(GetMySchedulesDocument, options);
        }
// @ts-ignore
export function useGetMySchedulesSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<GetMySchedulesQuery, GetMySchedulesQueryVariables>): Apollo.UseSuspenseQueryResult<GetMySchedulesQuery, GetMySchedulesQueryVariables>;
export function useGetMySchedulesSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetMySchedulesQuery, GetMySchedulesQueryVariables>): Apollo.UseSuspenseQueryResult<GetMySchedulesQuery | undefined, GetMySchedulesQueryVariables>;
export function useGetMySchedulesSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetMySchedulesQuery, GetMySchedulesQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetMySchedulesQuery, GetMySchedulesQueryVariables>(GetMySchedulesDocument, options);
        }
export type GetMySchedulesQueryHookResult = ReturnType<typeof useGetMySchedulesQuery>;
export type GetMySchedulesLazyQueryHookResult = ReturnType<typeof useGetMySchedulesLazyQuery>;
export type GetMySchedulesSuspenseQueryHookResult = ReturnType<typeof useGetMySchedulesSuspenseQuery>;
export type GetMySchedulesQueryResult = Apollo.QueryResult<GetMySchedulesQuery, GetMySchedulesQueryVariables>;
export const GetScheduleFormOptionsDocument = gql`
    query GetScheduleFormOptions {
  events {
    id
    title
    status
  }
  volunteers(page: {page: 1, limit: 100}) {
    items {
      id
      fullName
      email
    }
  }
  allVolunteers(input: {page: 1, pageSize: 100}) {
    items {
      id
      fullName
      skills {
        id
        name
      }
    }
  }
}
    `;

/**
 * __useGetScheduleFormOptionsQuery__
 *
 * To run a query within a React component, call `useGetScheduleFormOptionsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetScheduleFormOptionsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetScheduleFormOptionsQuery({
 *   variables: {
 *   },
 * });
 */
export function useGetScheduleFormOptionsQuery(baseOptions?: Apollo.QueryHookOptions<GetScheduleFormOptionsQuery, GetScheduleFormOptionsQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetScheduleFormOptionsQuery, GetScheduleFormOptionsQueryVariables>(GetScheduleFormOptionsDocument, options);
      }
export function useGetScheduleFormOptionsLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetScheduleFormOptionsQuery, GetScheduleFormOptionsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetScheduleFormOptionsQuery, GetScheduleFormOptionsQueryVariables>(GetScheduleFormOptionsDocument, options);
        }
// @ts-ignore
export function useGetScheduleFormOptionsSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<GetScheduleFormOptionsQuery, GetScheduleFormOptionsQueryVariables>): Apollo.UseSuspenseQueryResult<GetScheduleFormOptionsQuery, GetScheduleFormOptionsQueryVariables>;
export function useGetScheduleFormOptionsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetScheduleFormOptionsQuery, GetScheduleFormOptionsQueryVariables>): Apollo.UseSuspenseQueryResult<GetScheduleFormOptionsQuery | undefined, GetScheduleFormOptionsQueryVariables>;
export function useGetScheduleFormOptionsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetScheduleFormOptionsQuery, GetScheduleFormOptionsQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetScheduleFormOptionsQuery, GetScheduleFormOptionsQueryVariables>(GetScheduleFormOptionsDocument, options);
        }
export type GetScheduleFormOptionsQueryHookResult = ReturnType<typeof useGetScheduleFormOptionsQuery>;
export type GetScheduleFormOptionsLazyQueryHookResult = ReturnType<typeof useGetScheduleFormOptionsLazyQuery>;
export type GetScheduleFormOptionsSuspenseQueryHookResult = ReturnType<typeof useGetScheduleFormOptionsSuspenseQuery>;
export type GetScheduleFormOptionsQueryResult = Apollo.QueryResult<GetScheduleFormOptionsQuery, GetScheduleFormOptionsQueryVariables>;
export const CreateScheduleDocument = gql`
    mutation CreateSchedule($input: CreateScheduleInput!) {
  createSchedule(input: $input) {
    volunteerId
    shiftId
    isAssigned
    state
    notes
    createdAt
    updatedAt
    volunteer {
      id
      email
      fullName
      role
      isEmailVerified
    }
    shift {
      id
      eventId
      shiftName
      shiftDate
      startTime
      endTime
      quota
    }
  }
}
    `;
export type CreateScheduleMutationFn = Apollo.MutationFunction<CreateScheduleMutation, CreateScheduleMutationVariables>;

/**
 * __useCreateScheduleMutation__
 *
 * To run a mutation, you first call `useCreateScheduleMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateScheduleMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createScheduleMutation, { data, loading, error }] = useCreateScheduleMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCreateScheduleMutation(baseOptions?: Apollo.MutationHookOptions<CreateScheduleMutation, CreateScheduleMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<CreateScheduleMutation, CreateScheduleMutationVariables>(CreateScheduleDocument, options);
      }
export type CreateScheduleMutationHookResult = ReturnType<typeof useCreateScheduleMutation>;
export type CreateScheduleMutationResult = Apollo.MutationResult<CreateScheduleMutation>;
export type CreateScheduleMutationOptions = Apollo.BaseMutationOptions<CreateScheduleMutation, CreateScheduleMutationVariables>;
export const UpdateScheduleDocument = gql`
    mutation UpdateSchedule($volunteerId: Int!, $shiftId: Int!, $input: UpdateScheduleInput!) {
  updateSchedule(volunteerId: $volunteerId, shiftId: $shiftId, input: $input) {
    volunteerId
    shiftId
    isAssigned
    state
    notes
    createdAt
    updatedAt
    volunteer {
      id
      email
      fullName
      role
      isEmailVerified
    }
    shift {
      id
      eventId
      shiftName
      shiftDate
      startTime
      endTime
      quota
    }
  }
}
    `;
export type UpdateScheduleMutationFn = Apollo.MutationFunction<UpdateScheduleMutation, UpdateScheduleMutationVariables>;

/**
 * __useUpdateScheduleMutation__
 *
 * To run a mutation, you first call `useUpdateScheduleMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateScheduleMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateScheduleMutation, { data, loading, error }] = useUpdateScheduleMutation({
 *   variables: {
 *      volunteerId: // value for 'volunteerId'
 *      shiftId: // value for 'shiftId'
 *      input: // value for 'input'
 *   },
 * });
 */
export function useUpdateScheduleMutation(baseOptions?: Apollo.MutationHookOptions<UpdateScheduleMutation, UpdateScheduleMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<UpdateScheduleMutation, UpdateScheduleMutationVariables>(UpdateScheduleDocument, options);
      }
export type UpdateScheduleMutationHookResult = ReturnType<typeof useUpdateScheduleMutation>;
export type UpdateScheduleMutationResult = Apollo.MutationResult<UpdateScheduleMutation>;
export type UpdateScheduleMutationOptions = Apollo.BaseMutationOptions<UpdateScheduleMutation, UpdateScheduleMutationVariables>;
export const DeleteScheduleDocument = gql`
    mutation DeleteSchedule($volunteerId: Int!, $shiftId: Int!) {
  deleteSchedule(volunteerId: $volunteerId, shiftId: $shiftId)
}
    `;
export type DeleteScheduleMutationFn = Apollo.MutationFunction<DeleteScheduleMutation, DeleteScheduleMutationVariables>;

/**
 * __useDeleteScheduleMutation__
 *
 * To run a mutation, you first call `useDeleteScheduleMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteScheduleMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteScheduleMutation, { data, loading, error }] = useDeleteScheduleMutation({
 *   variables: {
 *      volunteerId: // value for 'volunteerId'
 *      shiftId: // value for 'shiftId'
 *   },
 * });
 */
export function useDeleteScheduleMutation(baseOptions?: Apollo.MutationHookOptions<DeleteScheduleMutation, DeleteScheduleMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<DeleteScheduleMutation, DeleteScheduleMutationVariables>(DeleteScheduleDocument, options);
      }
export type DeleteScheduleMutationHookResult = ReturnType<typeof useDeleteScheduleMutation>;
export type DeleteScheduleMutationResult = Apollo.MutationResult<DeleteScheduleMutation>;
export type DeleteScheduleMutationOptions = Apollo.BaseMutationOptions<DeleteScheduleMutation, DeleteScheduleMutationVariables>;
export const SignUpForShiftDocument = gql`
    mutation SignUpForShift($shiftId: Int!) {
  signUpForShift(shiftId: $shiftId) {
    volunteerId
    shiftId
    isAssigned
    state
    notes
  }
}
    `;
export type SignUpForShiftMutationFn = Apollo.MutationFunction<SignUpForShiftMutation, SignUpForShiftMutationVariables>;

/**
 * __useSignUpForShiftMutation__
 *
 * To run a mutation, you first call `useSignUpForShiftMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSignUpForShiftMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [signUpForShiftMutation, { data, loading, error }] = useSignUpForShiftMutation({
 *   variables: {
 *      shiftId: // value for 'shiftId'
 *   },
 * });
 */
export function useSignUpForShiftMutation(baseOptions?: Apollo.MutationHookOptions<SignUpForShiftMutation, SignUpForShiftMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<SignUpForShiftMutation, SignUpForShiftMutationVariables>(SignUpForShiftDocument, options);
      }
export type SignUpForShiftMutationHookResult = ReturnType<typeof useSignUpForShiftMutation>;
export type SignUpForShiftMutationResult = Apollo.MutationResult<SignUpForShiftMutation>;
export type SignUpForShiftMutationOptions = Apollo.BaseMutationOptions<SignUpForShiftMutation, SignUpForShiftMutationVariables>;
export const CancelSignupDocument = gql`
    mutation CancelSignup($shiftId: Int!, $note: String) {
  cancelSignup(shiftId: $shiftId, note: $note) {
    volunteerId
    shiftId
    isAssigned
    state
    notes
  }
}
    `;
export type CancelSignupMutationFn = Apollo.MutationFunction<CancelSignupMutation, CancelSignupMutationVariables>;

/**
 * __useCancelSignupMutation__
 *
 * To run a mutation, you first call `useCancelSignupMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCancelSignupMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [cancelSignupMutation, { data, loading, error }] = useCancelSignupMutation({
 *   variables: {
 *      shiftId: // value for 'shiftId'
 *      note: // value for 'note'
 *   },
 * });
 */
export function useCancelSignupMutation(baseOptions?: Apollo.MutationHookOptions<CancelSignupMutation, CancelSignupMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<CancelSignupMutation, CancelSignupMutationVariables>(CancelSignupDocument, options);
      }
export type CancelSignupMutationHookResult = ReturnType<typeof useCancelSignupMutation>;
export type CancelSignupMutationResult = Apollo.MutationResult<CancelSignupMutation>;
export type CancelSignupMutationOptions = Apollo.BaseMutationOptions<CancelSignupMutation, CancelSignupMutationVariables>;
export const JoinShiftWaitlistDocument = gql`
    mutation JoinShiftWaitlist($shiftId: Int!) {
  joinShiftWaitlist(shiftId: $shiftId) {
    shiftId
    volunteerId
    state
  }
}
    `;
export type JoinShiftWaitlistMutationFn = Apollo.MutationFunction<JoinShiftWaitlistMutation, JoinShiftWaitlistMutationVariables>;

/**
 * __useJoinShiftWaitlistMutation__
 *
 * To run a mutation, you first call `useJoinShiftWaitlistMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useJoinShiftWaitlistMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [joinShiftWaitlistMutation, { data, loading, error }] = useJoinShiftWaitlistMutation({
 *   variables: {
 *      shiftId: // value for 'shiftId'
 *   },
 * });
 */
export function useJoinShiftWaitlistMutation(baseOptions?: Apollo.MutationHookOptions<JoinShiftWaitlistMutation, JoinShiftWaitlistMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<JoinShiftWaitlistMutation, JoinShiftWaitlistMutationVariables>(JoinShiftWaitlistDocument, options);
      }
export type JoinShiftWaitlistMutationHookResult = ReturnType<typeof useJoinShiftWaitlistMutation>;
export type JoinShiftWaitlistMutationResult = Apollo.MutationResult<JoinShiftWaitlistMutation>;
export type JoinShiftWaitlistMutationOptions = Apollo.BaseMutationOptions<JoinShiftWaitlistMutation, JoinShiftWaitlistMutationVariables>;
export const LeaveShiftWaitlistDocument = gql`
    mutation LeaveShiftWaitlist($shiftId: Int!) {
  leaveShiftWaitlist(shiftId: $shiftId) {
    shiftId
    volunteerId
    state
  }
}
    `;
export type LeaveShiftWaitlistMutationFn = Apollo.MutationFunction<LeaveShiftWaitlistMutation, LeaveShiftWaitlistMutationVariables>;

/**
 * __useLeaveShiftWaitlistMutation__
 *
 * To run a mutation, you first call `useLeaveShiftWaitlistMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useLeaveShiftWaitlistMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [leaveShiftWaitlistMutation, { data, loading, error }] = useLeaveShiftWaitlistMutation({
 *   variables: {
 *      shiftId: // value for 'shiftId'
 *   },
 * });
 */
export function useLeaveShiftWaitlistMutation(baseOptions?: Apollo.MutationHookOptions<LeaveShiftWaitlistMutation, LeaveShiftWaitlistMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<LeaveShiftWaitlistMutation, LeaveShiftWaitlistMutationVariables>(LeaveShiftWaitlistDocument, options);
      }
export type LeaveShiftWaitlistMutationHookResult = ReturnType<typeof useLeaveShiftWaitlistMutation>;
export type LeaveShiftWaitlistMutationResult = Apollo.MutationResult<LeaveShiftWaitlistMutation>;
export type LeaveShiftWaitlistMutationOptions = Apollo.BaseMutationOptions<LeaveShiftWaitlistMutation, LeaveShiftWaitlistMutationVariables>;
export const JoinEventWaitlistDocument = gql`
    mutation JoinEventWaitlist($eventId: Int!) {
  joinEventWaitlist(eventId: $eventId) {
    shiftId
    volunteerId
    state
  }
}
    `;
export type JoinEventWaitlistMutationFn = Apollo.MutationFunction<JoinEventWaitlistMutation, JoinEventWaitlistMutationVariables>;

/**
 * __useJoinEventWaitlistMutation__
 *
 * To run a mutation, you first call `useJoinEventWaitlistMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useJoinEventWaitlistMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [joinEventWaitlistMutation, { data, loading, error }] = useJoinEventWaitlistMutation({
 *   variables: {
 *      eventId: // value for 'eventId'
 *   },
 * });
 */
export function useJoinEventWaitlistMutation(baseOptions?: Apollo.MutationHookOptions<JoinEventWaitlistMutation, JoinEventWaitlistMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<JoinEventWaitlistMutation, JoinEventWaitlistMutationVariables>(JoinEventWaitlistDocument, options);
      }
export type JoinEventWaitlistMutationHookResult = ReturnType<typeof useJoinEventWaitlistMutation>;
export type JoinEventWaitlistMutationResult = Apollo.MutationResult<JoinEventWaitlistMutation>;
export type JoinEventWaitlistMutationOptions = Apollo.BaseMutationOptions<JoinEventWaitlistMutation, JoinEventWaitlistMutationVariables>;
export const LeaveEventWaitlistDocument = gql`
    mutation LeaveEventWaitlist($eventId: Int!) {
  leaveEventWaitlist(eventId: $eventId) {
    shiftId
    volunteerId
    state
  }
}
    `;
export type LeaveEventWaitlistMutationFn = Apollo.MutationFunction<LeaveEventWaitlistMutation, LeaveEventWaitlistMutationVariables>;

/**
 * __useLeaveEventWaitlistMutation__
 *
 * To run a mutation, you first call `useLeaveEventWaitlistMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useLeaveEventWaitlistMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [leaveEventWaitlistMutation, { data, loading, error }] = useLeaveEventWaitlistMutation({
 *   variables: {
 *      eventId: // value for 'eventId'
 *   },
 * });
 */
export function useLeaveEventWaitlistMutation(baseOptions?: Apollo.MutationHookOptions<LeaveEventWaitlistMutation, LeaveEventWaitlistMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<LeaveEventWaitlistMutation, LeaveEventWaitlistMutationVariables>(LeaveEventWaitlistDocument, options);
      }
export type LeaveEventWaitlistMutationHookResult = ReturnType<typeof useLeaveEventWaitlistMutation>;
export type LeaveEventWaitlistMutationResult = Apollo.MutationResult<LeaveEventWaitlistMutation>;
export type LeaveEventWaitlistMutationOptions = Apollo.BaseMutationOptions<LeaveEventWaitlistMutation, LeaveEventWaitlistMutationVariables>;
export const PromoteFromWaitlistDocument = gql`
    mutation PromoteFromWaitlist($shiftId: Int!, $volunteerId: Int!) {
  promoteFromWaitlist(shiftId: $shiftId, volunteerId: $volunteerId) {
    shiftId
    volunteerId
    state
  }
}
    `;
export type PromoteFromWaitlistMutationFn = Apollo.MutationFunction<PromoteFromWaitlistMutation, PromoteFromWaitlistMutationVariables>;

/**
 * __usePromoteFromWaitlistMutation__
 *
 * To run a mutation, you first call `usePromoteFromWaitlistMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `usePromoteFromWaitlistMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [promoteFromWaitlistMutation, { data, loading, error }] = usePromoteFromWaitlistMutation({
 *   variables: {
 *      shiftId: // value for 'shiftId'
 *      volunteerId: // value for 'volunteerId'
 *   },
 * });
 */
export function usePromoteFromWaitlistMutation(baseOptions?: Apollo.MutationHookOptions<PromoteFromWaitlistMutation, PromoteFromWaitlistMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<PromoteFromWaitlistMutation, PromoteFromWaitlistMutationVariables>(PromoteFromWaitlistDocument, options);
      }
export type PromoteFromWaitlistMutationHookResult = ReturnType<typeof usePromoteFromWaitlistMutation>;
export type PromoteFromWaitlistMutationResult = Apollo.MutationResult<PromoteFromWaitlistMutation>;
export type PromoteFromWaitlistMutationOptions = Apollo.BaseMutationOptions<PromoteFromWaitlistMutation, PromoteFromWaitlistMutationVariables>;
export const GetShiftsDocument = gql`
    query GetShifts($eventId: Int!) {
  shifts(eventId: $eventId) {
    id
    eventId
    shiftName
    shiftDate
    startTime
    endTime
    quota
    description
    expRequired
    signedUpCount
    slotsLeft
    requiredSkills {
      id
      name
    }
  }
}
    `;

/**
 * __useGetShiftsQuery__
 *
 * To run a query within a React component, call `useGetShiftsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetShiftsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetShiftsQuery({
 *   variables: {
 *      eventId: // value for 'eventId'
 *   },
 * });
 */
export function useGetShiftsQuery(baseOptions: Apollo.QueryHookOptions<GetShiftsQuery, GetShiftsQueryVariables> & ({ variables: GetShiftsQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetShiftsQuery, GetShiftsQueryVariables>(GetShiftsDocument, options);
      }
export function useGetShiftsLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetShiftsQuery, GetShiftsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetShiftsQuery, GetShiftsQueryVariables>(GetShiftsDocument, options);
        }
// @ts-ignore
export function useGetShiftsSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<GetShiftsQuery, GetShiftsQueryVariables>): Apollo.UseSuspenseQueryResult<GetShiftsQuery, GetShiftsQueryVariables>;
export function useGetShiftsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetShiftsQuery, GetShiftsQueryVariables>): Apollo.UseSuspenseQueryResult<GetShiftsQuery | undefined, GetShiftsQueryVariables>;
export function useGetShiftsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetShiftsQuery, GetShiftsQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetShiftsQuery, GetShiftsQueryVariables>(GetShiftsDocument, options);
        }
export type GetShiftsQueryHookResult = ReturnType<typeof useGetShiftsQuery>;
export type GetShiftsLazyQueryHookResult = ReturnType<typeof useGetShiftsLazyQuery>;
export type GetShiftsSuspenseQueryHookResult = ReturnType<typeof useGetShiftsSuspenseQuery>;
export type GetShiftsQueryResult = Apollo.QueryResult<GetShiftsQuery, GetShiftsQueryVariables>;
export const CreateShiftDocument = gql`
    mutation CreateShift($input: CreateShiftInput!) {
  createShift(input: $input) {
    id
    eventId
    shiftName
    shiftDate
    startTime
    endTime
    quota
    description
    expRequired
    signedUpCount
    slotsLeft
    requiredSkills {
      id
      name
    }
  }
}
    `;
export type CreateShiftMutationFn = Apollo.MutationFunction<CreateShiftMutation, CreateShiftMutationVariables>;

/**
 * __useCreateShiftMutation__
 *
 * To run a mutation, you first call `useCreateShiftMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateShiftMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createShiftMutation, { data, loading, error }] = useCreateShiftMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCreateShiftMutation(baseOptions?: Apollo.MutationHookOptions<CreateShiftMutation, CreateShiftMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<CreateShiftMutation, CreateShiftMutationVariables>(CreateShiftDocument, options);
      }
export type CreateShiftMutationHookResult = ReturnType<typeof useCreateShiftMutation>;
export type CreateShiftMutationResult = Apollo.MutationResult<CreateShiftMutation>;
export type CreateShiftMutationOptions = Apollo.BaseMutationOptions<CreateShiftMutation, CreateShiftMutationVariables>;
export const UpdateShiftDocument = gql`
    mutation UpdateShift($id: Int!, $input: UpdateShiftInput!) {
  updateShift(id: $id, input: $input) {
    id
    eventId
    shiftName
    shiftDate
    startTime
    endTime
    quota
    description
    expRequired
    signedUpCount
    slotsLeft
    requiredSkills {
      id
      name
    }
  }
}
    `;
export type UpdateShiftMutationFn = Apollo.MutationFunction<UpdateShiftMutation, UpdateShiftMutationVariables>;

/**
 * __useUpdateShiftMutation__
 *
 * To run a mutation, you first call `useUpdateShiftMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateShiftMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateShiftMutation, { data, loading, error }] = useUpdateShiftMutation({
 *   variables: {
 *      id: // value for 'id'
 *      input: // value for 'input'
 *   },
 * });
 */
export function useUpdateShiftMutation(baseOptions?: Apollo.MutationHookOptions<UpdateShiftMutation, UpdateShiftMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<UpdateShiftMutation, UpdateShiftMutationVariables>(UpdateShiftDocument, options);
      }
export type UpdateShiftMutationHookResult = ReturnType<typeof useUpdateShiftMutation>;
export type UpdateShiftMutationResult = Apollo.MutationResult<UpdateShiftMutation>;
export type UpdateShiftMutationOptions = Apollo.BaseMutationOptions<UpdateShiftMutation, UpdateShiftMutationVariables>;
export const DeleteShiftDocument = gql`
    mutation DeleteShift($id: Int!) {
  deleteShift(id: $id)
}
    `;
export type DeleteShiftMutationFn = Apollo.MutationFunction<DeleteShiftMutation, DeleteShiftMutationVariables>;

/**
 * __useDeleteShiftMutation__
 *
 * To run a mutation, you first call `useDeleteShiftMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteShiftMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteShiftMutation, { data, loading, error }] = useDeleteShiftMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useDeleteShiftMutation(baseOptions?: Apollo.MutationHookOptions<DeleteShiftMutation, DeleteShiftMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<DeleteShiftMutation, DeleteShiftMutationVariables>(DeleteShiftDocument, options);
      }
export type DeleteShiftMutationHookResult = ReturnType<typeof useDeleteShiftMutation>;
export type DeleteShiftMutationResult = Apollo.MutationResult<DeleteShiftMutation>;
export type DeleteShiftMutationOptions = Apollo.BaseMutationOptions<DeleteShiftMutation, DeleteShiftMutationVariables>;
export const AvailableShiftsDocument = gql`
    query AvailableShifts($filter: AvailableShiftsFilterInput) {
  availableShifts(filter: $filter) {
    id
    eventId
    shiftName
    shiftDate
    startTime
    endTime
    quota
    description
    expRequired
    signedUpCount
    slotsLeft
    viewerSignedUp
    hasTimeConflict
    canApply
    viewerWaitlisted
    canJoinWaitlist
    requiredSkills {
      id
      name
    }
    conflictingShifts {
      shiftId
      shiftName
      startTime
      endTime
    }
  }
}
    `;

/**
 * __useAvailableShiftsQuery__
 *
 * To run a query within a React component, call `useAvailableShiftsQuery` and pass it any options that fit your needs.
 * When your component renders, `useAvailableShiftsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useAvailableShiftsQuery({
 *   variables: {
 *      filter: // value for 'filter'
 *   },
 * });
 */
export function useAvailableShiftsQuery(baseOptions?: Apollo.QueryHookOptions<AvailableShiftsQuery, AvailableShiftsQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<AvailableShiftsQuery, AvailableShiftsQueryVariables>(AvailableShiftsDocument, options);
      }
export function useAvailableShiftsLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<AvailableShiftsQuery, AvailableShiftsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<AvailableShiftsQuery, AvailableShiftsQueryVariables>(AvailableShiftsDocument, options);
        }
// @ts-ignore
export function useAvailableShiftsSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<AvailableShiftsQuery, AvailableShiftsQueryVariables>): Apollo.UseSuspenseQueryResult<AvailableShiftsQuery, AvailableShiftsQueryVariables>;
export function useAvailableShiftsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<AvailableShiftsQuery, AvailableShiftsQueryVariables>): Apollo.UseSuspenseQueryResult<AvailableShiftsQuery | undefined, AvailableShiftsQueryVariables>;
export function useAvailableShiftsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<AvailableShiftsQuery, AvailableShiftsQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<AvailableShiftsQuery, AvailableShiftsQueryVariables>(AvailableShiftsDocument, options);
        }
export type AvailableShiftsQueryHookResult = ReturnType<typeof useAvailableShiftsQuery>;
export type AvailableShiftsLazyQueryHookResult = ReturnType<typeof useAvailableShiftsLazyQuery>;
export type AvailableShiftsSuspenseQueryHookResult = ReturnType<typeof useAvailableShiftsSuspenseQuery>;
export type AvailableShiftsQueryResult = Apollo.QueryResult<AvailableShiftsQuery, AvailableShiftsQueryVariables>;
export const GetSkillsDocument = gql`
    query GetSkills {
  skills {
    id
    name
  }
}
    `;

/**
 * __useGetSkillsQuery__
 *
 * To run a query within a React component, call `useGetSkillsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetSkillsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetSkillsQuery({
 *   variables: {
 *   },
 * });
 */
export function useGetSkillsQuery(baseOptions?: Apollo.QueryHookOptions<GetSkillsQuery, GetSkillsQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetSkillsQuery, GetSkillsQueryVariables>(GetSkillsDocument, options);
      }
export function useGetSkillsLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetSkillsQuery, GetSkillsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetSkillsQuery, GetSkillsQueryVariables>(GetSkillsDocument, options);
        }
// @ts-ignore
export function useGetSkillsSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<GetSkillsQuery, GetSkillsQueryVariables>): Apollo.UseSuspenseQueryResult<GetSkillsQuery, GetSkillsQueryVariables>;
export function useGetSkillsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetSkillsQuery, GetSkillsQueryVariables>): Apollo.UseSuspenseQueryResult<GetSkillsQuery | undefined, GetSkillsQueryVariables>;
export function useGetSkillsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetSkillsQuery, GetSkillsQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetSkillsQuery, GetSkillsQueryVariables>(GetSkillsDocument, options);
        }
export type GetSkillsQueryHookResult = ReturnType<typeof useGetSkillsQuery>;
export type GetSkillsLazyQueryHookResult = ReturnType<typeof useGetSkillsLazyQuery>;
export type GetSkillsSuspenseQueryHookResult = ReturnType<typeof useGetSkillsSuspenseQuery>;
export type GetSkillsQueryResult = Apollo.QueryResult<GetSkillsQuery, GetSkillsQueryVariables>;
export const GetMyVolunteersDocument = gql`
    query GetMyVolunteers($input: VolunteerListInput) {
  myVolunteers(input: $input) {
    ...VolunteerPageFields
  }
}
    ${VolunteerPageFieldsFragmentDoc}
${VolunteerListFieldsFragmentDoc}`;

/**
 * __useGetMyVolunteersQuery__
 *
 * To run a query within a React component, call `useGetMyVolunteersQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetMyVolunteersQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetMyVolunteersQuery({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useGetMyVolunteersQuery(baseOptions?: Apollo.QueryHookOptions<GetMyVolunteersQuery, GetMyVolunteersQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetMyVolunteersQuery, GetMyVolunteersQueryVariables>(GetMyVolunteersDocument, options);
      }
export function useGetMyVolunteersLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetMyVolunteersQuery, GetMyVolunteersQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetMyVolunteersQuery, GetMyVolunteersQueryVariables>(GetMyVolunteersDocument, options);
        }
// @ts-ignore
export function useGetMyVolunteersSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<GetMyVolunteersQuery, GetMyVolunteersQueryVariables>): Apollo.UseSuspenseQueryResult<GetMyVolunteersQuery, GetMyVolunteersQueryVariables>;
export function useGetMyVolunteersSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetMyVolunteersQuery, GetMyVolunteersQueryVariables>): Apollo.UseSuspenseQueryResult<GetMyVolunteersQuery | undefined, GetMyVolunteersQueryVariables>;
export function useGetMyVolunteersSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetMyVolunteersQuery, GetMyVolunteersQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetMyVolunteersQuery, GetMyVolunteersQueryVariables>(GetMyVolunteersDocument, options);
        }
export type GetMyVolunteersQueryHookResult = ReturnType<typeof useGetMyVolunteersQuery>;
export type GetMyVolunteersLazyQueryHookResult = ReturnType<typeof useGetMyVolunteersLazyQuery>;
export type GetMyVolunteersSuspenseQueryHookResult = ReturnType<typeof useGetMyVolunteersSuspenseQuery>;
export type GetMyVolunteersQueryResult = Apollo.QueryResult<GetMyVolunteersQuery, GetMyVolunteersQueryVariables>;
export const GetAllVolunteersDocument = gql`
    query GetAllVolunteers($input: VolunteerListInput) {
  allVolunteers(input: $input) {
    ...VolunteerPageFields
  }
}
    ${VolunteerPageFieldsFragmentDoc}
${VolunteerListFieldsFragmentDoc}`;

/**
 * __useGetAllVolunteersQuery__
 *
 * To run a query within a React component, call `useGetAllVolunteersQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetAllVolunteersQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetAllVolunteersQuery({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useGetAllVolunteersQuery(baseOptions?: Apollo.QueryHookOptions<GetAllVolunteersQuery, GetAllVolunteersQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetAllVolunteersQuery, GetAllVolunteersQueryVariables>(GetAllVolunteersDocument, options);
      }
export function useGetAllVolunteersLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetAllVolunteersQuery, GetAllVolunteersQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetAllVolunteersQuery, GetAllVolunteersQueryVariables>(GetAllVolunteersDocument, options);
        }
// @ts-ignore
export function useGetAllVolunteersSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<GetAllVolunteersQuery, GetAllVolunteersQueryVariables>): Apollo.UseSuspenseQueryResult<GetAllVolunteersQuery, GetAllVolunteersQueryVariables>;
export function useGetAllVolunteersSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetAllVolunteersQuery, GetAllVolunteersQueryVariables>): Apollo.UseSuspenseQueryResult<GetAllVolunteersQuery | undefined, GetAllVolunteersQueryVariables>;
export function useGetAllVolunteersSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetAllVolunteersQuery, GetAllVolunteersQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetAllVolunteersQuery, GetAllVolunteersQueryVariables>(GetAllVolunteersDocument, options);
        }
export type GetAllVolunteersQueryHookResult = ReturnType<typeof useGetAllVolunteersQuery>;
export type GetAllVolunteersLazyQueryHookResult = ReturnType<typeof useGetAllVolunteersLazyQuery>;
export type GetAllVolunteersSuspenseQueryHookResult = ReturnType<typeof useGetAllVolunteersSuspenseQuery>;
export type GetAllVolunteersQueryResult = Apollo.QueryResult<GetAllVolunteersQuery, GetAllVolunteersQueryVariables>;
export const GetVolunteerProfileDocument = gql`
    query GetVolunteerProfile($volunteerId: Int!) {
  volunteerProfile(volunteerId: $volunteerId) {
    id
    fullName
    location
    skills {
      id
      name
    }
    accountStatus
    isAvailable
    canViewPrivateProfile
    privateProfile {
      email
      phoneNumber
      dateOfBirth
      gender
    }
  }
}
    `;

/**
 * __useGetVolunteerProfileQuery__
 *
 * To run a query within a React component, call `useGetVolunteerProfileQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetVolunteerProfileQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetVolunteerProfileQuery({
 *   variables: {
 *      volunteerId: // value for 'volunteerId'
 *   },
 * });
 */
export function useGetVolunteerProfileQuery(baseOptions: Apollo.QueryHookOptions<GetVolunteerProfileQuery, GetVolunteerProfileQueryVariables> & ({ variables: GetVolunteerProfileQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetVolunteerProfileQuery, GetVolunteerProfileQueryVariables>(GetVolunteerProfileDocument, options);
      }
export function useGetVolunteerProfileLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetVolunteerProfileQuery, GetVolunteerProfileQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetVolunteerProfileQuery, GetVolunteerProfileQueryVariables>(GetVolunteerProfileDocument, options);
        }
// @ts-ignore
export function useGetVolunteerProfileSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<GetVolunteerProfileQuery, GetVolunteerProfileQueryVariables>): Apollo.UseSuspenseQueryResult<GetVolunteerProfileQuery, GetVolunteerProfileQueryVariables>;
export function useGetVolunteerProfileSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetVolunteerProfileQuery, GetVolunteerProfileQueryVariables>): Apollo.UseSuspenseQueryResult<GetVolunteerProfileQuery | undefined, GetVolunteerProfileQueryVariables>;
export function useGetVolunteerProfileSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetVolunteerProfileQuery, GetVolunteerProfileQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetVolunteerProfileQuery, GetVolunteerProfileQueryVariables>(GetVolunteerProfileDocument, options);
        }
export type GetVolunteerProfileQueryHookResult = ReturnType<typeof useGetVolunteerProfileQuery>;
export type GetVolunteerProfileLazyQueryHookResult = ReturnType<typeof useGetVolunteerProfileLazyQuery>;
export type GetVolunteerProfileSuspenseQueryHookResult = ReturnType<typeof useGetVolunteerProfileSuspenseQuery>;
export type GetVolunteerProfileQueryResult = Apollo.QueryResult<GetVolunteerProfileQuery, GetVolunteerProfileQueryVariables>;
export const GetVolunteerFilterOptionsDocument = gql`
    query GetVolunteerFilterOptions {
  volunteerFilterOptions {
    locations
    skills {
      id
      name
    }
  }
}
    `;

/**
 * __useGetVolunteerFilterOptionsQuery__
 *
 * To run a query within a React component, call `useGetVolunteerFilterOptionsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetVolunteerFilterOptionsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetVolunteerFilterOptionsQuery({
 *   variables: {
 *   },
 * });
 */
export function useGetVolunteerFilterOptionsQuery(baseOptions?: Apollo.QueryHookOptions<GetVolunteerFilterOptionsQuery, GetVolunteerFilterOptionsQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetVolunteerFilterOptionsQuery, GetVolunteerFilterOptionsQueryVariables>(GetVolunteerFilterOptionsDocument, options);
      }
export function useGetVolunteerFilterOptionsLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetVolunteerFilterOptionsQuery, GetVolunteerFilterOptionsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetVolunteerFilterOptionsQuery, GetVolunteerFilterOptionsQueryVariables>(GetVolunteerFilterOptionsDocument, options);
        }
// @ts-ignore
export function useGetVolunteerFilterOptionsSuspenseQuery(baseOptions?: Apollo.SuspenseQueryHookOptions<GetVolunteerFilterOptionsQuery, GetVolunteerFilterOptionsQueryVariables>): Apollo.UseSuspenseQueryResult<GetVolunteerFilterOptionsQuery, GetVolunteerFilterOptionsQueryVariables>;
export function useGetVolunteerFilterOptionsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetVolunteerFilterOptionsQuery, GetVolunteerFilterOptionsQueryVariables>): Apollo.UseSuspenseQueryResult<GetVolunteerFilterOptionsQuery | undefined, GetVolunteerFilterOptionsQueryVariables>;
export function useGetVolunteerFilterOptionsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetVolunteerFilterOptionsQuery, GetVolunteerFilterOptionsQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetVolunteerFilterOptionsQuery, GetVolunteerFilterOptionsQueryVariables>(GetVolunteerFilterOptionsDocument, options);
        }
export type GetVolunteerFilterOptionsQueryHookResult = ReturnType<typeof useGetVolunteerFilterOptionsQuery>;
export type GetVolunteerFilterOptionsLazyQueryHookResult = ReturnType<typeof useGetVolunteerFilterOptionsLazyQuery>;
export type GetVolunteerFilterOptionsSuspenseQueryHookResult = ReturnType<typeof useGetVolunteerFilterOptionsSuspenseQuery>;
export type GetVolunteerFilterOptionsQueryResult = Apollo.QueryResult<GetVolunteerFilterOptionsQuery, GetVolunteerFilterOptionsQueryVariables>;
export const CreateVolunteerDocument = gql`
    mutation CreateVolunteer($input: CreateVolunteerInput!) {
  createVolunteer(input: $input) {
    success
    message
    volunteerId
    emailSent
  }
}
    `;
export type CreateVolunteerMutationFn = Apollo.MutationFunction<CreateVolunteerMutation, CreateVolunteerMutationVariables>;

/**
 * __useCreateVolunteerMutation__
 *
 * To run a mutation, you first call `useCreateVolunteerMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateVolunteerMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createVolunteerMutation, { data, loading, error }] = useCreateVolunteerMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCreateVolunteerMutation(baseOptions?: Apollo.MutationHookOptions<CreateVolunteerMutation, CreateVolunteerMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<CreateVolunteerMutation, CreateVolunteerMutationVariables>(CreateVolunteerDocument, options);
      }
export type CreateVolunteerMutationHookResult = ReturnType<typeof useCreateVolunteerMutation>;
export type CreateVolunteerMutationResult = Apollo.MutationResult<CreateVolunteerMutation>;
export type CreateVolunteerMutationOptions = Apollo.BaseMutationOptions<CreateVolunteerMutation, CreateVolunteerMutationVariables>;
export const AddExistingVolunteerDocument = gql`
    mutation AddExistingVolunteer($volunteerId: Int!) {
  addExistingVolunteer(volunteerId: $volunteerId) {
    success
    message
    volunteerId
  }
}
    `;
export type AddExistingVolunteerMutationFn = Apollo.MutationFunction<AddExistingVolunteerMutation, AddExistingVolunteerMutationVariables>;

/**
 * __useAddExistingVolunteerMutation__
 *
 * To run a mutation, you first call `useAddExistingVolunteerMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useAddExistingVolunteerMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [addExistingVolunteerMutation, { data, loading, error }] = useAddExistingVolunteerMutation({
 *   variables: {
 *      volunteerId: // value for 'volunteerId'
 *   },
 * });
 */
export function useAddExistingVolunteerMutation(baseOptions?: Apollo.MutationHookOptions<AddExistingVolunteerMutation, AddExistingVolunteerMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<AddExistingVolunteerMutation, AddExistingVolunteerMutationVariables>(AddExistingVolunteerDocument, options);
      }
export type AddExistingVolunteerMutationHookResult = ReturnType<typeof useAddExistingVolunteerMutation>;
export type AddExistingVolunteerMutationResult = Apollo.MutationResult<AddExistingVolunteerMutation>;
export type AddExistingVolunteerMutationOptions = Apollo.BaseMutationOptions<AddExistingVolunteerMutation, AddExistingVolunteerMutationVariables>;
export const RemoveVolunteerDocument = gql`
    mutation RemoveVolunteer($volunteerId: Int!) {
  removeVolunteer(volunteerId: $volunteerId) {
    success
    message
    volunteerId
    stillInMyVolunteers
  }
}
    `;
export type RemoveVolunteerMutationFn = Apollo.MutationFunction<RemoveVolunteerMutation, RemoveVolunteerMutationVariables>;

/**
 * __useRemoveVolunteerMutation__
 *
 * To run a mutation, you first call `useRemoveVolunteerMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRemoveVolunteerMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [removeVolunteerMutation, { data, loading, error }] = useRemoveVolunteerMutation({
 *   variables: {
 *      volunteerId: // value for 'volunteerId'
 *   },
 * });
 */
export function useRemoveVolunteerMutation(baseOptions?: Apollo.MutationHookOptions<RemoveVolunteerMutation, RemoveVolunteerMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<RemoveVolunteerMutation, RemoveVolunteerMutationVariables>(RemoveVolunteerDocument, options);
      }
export type RemoveVolunteerMutationHookResult = ReturnType<typeof useRemoveVolunteerMutation>;
export type RemoveVolunteerMutationResult = Apollo.MutationResult<RemoveVolunteerMutation>;
export type RemoveVolunteerMutationOptions = Apollo.BaseMutationOptions<RemoveVolunteerMutation, RemoveVolunteerMutationVariables>;