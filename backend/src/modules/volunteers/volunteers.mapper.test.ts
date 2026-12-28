import type { EventStatus } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import {
  mapVolunteerListItem,
  mapVolunteerProfile,
  type VolunteerRow,
} from './volunteers.mapper.js';

const COORDINATOR_ID = 18;
const OTHER_COORDINATOR_ID = 19;

function createRow(overrides: Partial<VolunteerRow> = {}): VolunteerRow {
  return {
    id: 5,
    fullName: 'Test Volunteer',
    email: 'volunteer@example.com',
    phone: null,
    dateOfBirth: null,
    gender: null,
    location: null,
    status: 'ACTIVE',
    isAvailable: true,
    volunteerSkills: [],
    managingCoordinators: [],
    schedules: [],
    ...overrides,
  };
}

function createSchedule(
  status: EventStatus = 'UPCOMING',
  coordinatorId = COORDINATOR_ID,
  isAssigned = true,
) {
  return {
    isAssigned,
    shift: {
      event: { coordinatorId, status },
    },
  };
}

describe('Volunteer relationship permissions', () => {
  it.each([
    ['ACTIVE', false, false, true, false],
    ['ACTIVE', true, false, false, true],
    ['ACTIVE', false, true, false, false],
    ['ACTIVE', true, true, false, false],
    ['INACTIVE', false, false, false, false],
    ['INACTIVE', true, false, false, true],
    ['INACTIVE', false, true, false, false],
    ['INACTIVE', true, true, false, false],
  ] as const)('status=%s direct=%s schedule=%s', (status, direct, schedule, canAdd, canRemove) => {
    const row = createRow({
      status,
      managingCoordinators: direct ? [{ coordinatorId: COORDINATOR_ID }] : [],
      schedules: schedule ? [createSchedule()] : [],
    });

    expect(mapVolunteerListItem(row, COORDINATOR_ID)).toMatchObject({
      hasDirectRelationship: direct,
      hasScheduleRelationship: schedule,
      canAddExisting: canAdd,
      canRemove,
    });
  });

  it('ignores relationships belonging to another coordinator', () => {
    const row = createRow({
      managingCoordinators: [{ coordinatorId: OTHER_COORDINATOR_ID }],
      schedules: [createSchedule('UPCOMING', OTHER_COORDINATOR_ID)],
    });

    expect(mapVolunteerListItem(row, COORDINATOR_ID)).toMatchObject({
      hasDirectRelationship: false,
      hasScheduleRelationship: false,
      canAddExisting: true,
      canRemove: false,
    });
  });
});

describe('Volunteer profile privacy', () => {
  it.each([
    ['DRAFT', false, false],
    ['UPCOMING', true, true],
    ['IN_PROGRESS', true, true],
    ['COMPLETED', true, false],
    ['CANCELLED', false, false],
  ] as const)('event status=%s', (status, hasSchedule, canViewPrivate) => {
    const row = createRow({
      schedules: [createSchedule(status)],
    });

    const result = mapVolunteerProfile(row, COORDINATOR_ID);

    expect(result.hasScheduleRelationship).toBe(hasSchedule);
    expect(result.canViewPrivateProfile).toBe(canViewPrivate);
    expect(result.privateProfile).toEqual(
      canViewPrivate
        ? {
            email: row.email,
            phoneNumber: null,
            dateOfBirth: null,
            gender: null,
          }
        : null,
    );
  });

  it('hides private information for direct relationships only', () => {
    const row = createRow({
      managingCoordinators: [{ coordinatorId: COORDINATOR_ID }],
    });

    expect(mapVolunteerProfile(row, COORDINATOR_ID)).toMatchObject({
      canViewPrivateProfile: false,
      privateProfile: null,
    });
  });

  it('ignores unassigned schedules', () => {
    const row = createRow({
      schedules: [createSchedule('UPCOMING', COORDINATOR_ID, false)],
    });

    expect(mapVolunteerProfile(row, COORDINATOR_ID)).toMatchObject({
      hasScheduleRelationship: false,
      canViewPrivateProfile: false,
      privateProfile: null,
    });
  });

  it('protects private information from other coordinators', () => {
    const row = createRow({
      schedules: [createSchedule('IN_PROGRESS', OTHER_COORDINATOR_ID)],
    });

    expect(mapVolunteerProfile(row, COORDINATOR_ID)).toMatchObject({
      canViewPrivateProfile: false,
      privateProfile: null,
    });
  });
});
