import type { EventStatus, UserGender, UserStatus } from '@prisma/client';
import { VolunteerGender, VolunteerStatus } from '../../generated/resolver-types.js';

const SCHEDULE_SCOPE_STATUSES = new Set<EventStatus>(['UPCOMING', 'IN_PROGRESS', 'COMPLETED']);
const PRIVATE_PROFILE_STATUSES = new Set<EventStatus>(['UPCOMING', 'IN_PROGRESS']);

export interface VolunteerRow {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  dateOfBirth: Date | null;
  gender: UserGender | null;
  location: string | null;
  status: UserStatus;
  isAvailable: boolean | null;
  volunteerSkills: Array<{ skill: { id: number; skillName: string } }>;
  managingCoordinators: Array<{ coordinatorId: number }>;
  schedules: Array<{
    isAssigned: boolean;
    shift: { event: { coordinatorId: number; status: EventStatus } };
  }>;
}

function toVolunteerStatus(status: UserStatus): VolunteerStatus {
  return status === 'ACTIVE' ? VolunteerStatus.Active : VolunteerStatus.Inactive;
}

function toVolunteerGender(gender: UserGender | null): VolunteerGender | null {
  if (!gender) return null;
  if (gender === 'MALE') return VolunteerGender.Male;
  if (gender === 'FEMALE') return VolunteerGender.Female;
  return VolunteerGender.Other;
}

export function mapVolunteerListItem(row: VolunteerRow, coordinatorId: number) {
  const hasDirectRelationship = row.managingCoordinators.some(
    (m) => m.coordinatorId === coordinatorId,
  );
  const hasScheduleRelationship = row.schedules.some(
    (s) =>
      s.isAssigned &&
      s.shift.event.coordinatorId === coordinatorId &&
      SCHEDULE_SCOPE_STATUSES.has(s.shift.event.status),
  );

  const skills = row.volunteerSkills
    .map((vs) => ({ id: vs.skill.id, name: vs.skill.skillName }))
    .sort((a, b) => a.name.localeCompare(b.name) || a.id - b.id);

  return {
    id: row.id,
    fullName: row.fullName,
    location: row.location,
    skills,
    accountStatus: toVolunteerStatus(row.status),
    isAvailable: row.isAvailable ?? false,
    hasDirectRelationship,
    hasScheduleRelationship,
    canRemove: hasDirectRelationship && !hasScheduleRelationship,
    canAddExisting: row.status === 'ACTIVE' && !hasDirectRelationship && !hasScheduleRelationship,
  };
}

export function mapVolunteerProfile(row: VolunteerRow, coordinatorId: number) {
  const base = mapVolunteerListItem(row, coordinatorId);
  const canViewPrivateProfile = row.schedules.some(
    (s) =>
      s.isAssigned &&
      s.shift.event.coordinatorId === coordinatorId &&
      PRIVATE_PROFILE_STATUSES.has(s.shift.event.status),
  );

  return {
    ...base,
    canViewPrivateProfile,
    privateProfile: canViewPrivateProfile
      ? {
          email: row.email,
          phoneNumber: row.phone,
          dateOfBirth: row.dateOfBirth ? row.dateOfBirth.toISOString().slice(0, 10) : null,
          gender: toVolunteerGender(row.gender),
        }
      : null,
  };
}
