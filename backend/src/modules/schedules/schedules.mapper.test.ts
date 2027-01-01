import { describe, expect, it } from 'vitest';
import { formatScheduleRecord } from './schedules.mapper.js';

describe('computed schedule state', () => {
  const time = new Date('2027-01-01T09:00:00Z');

  it.each([
    { isAssigned: true, waitlistedAt: null, state: 'ASSIGNED' },
    { isAssigned: true, waitlistedAt: time, state: 'ASSIGNED' },
    { isAssigned: false, waitlistedAt: time, state: 'WAITLISTED' },
    { isAssigned: false, waitlistedAt: null, state: 'INACTIVE' },
  ])('maps assigned=$isAssigned and waitlistedAt=$waitlistedAt to $state', (row) => {
    const result = formatScheduleRecord({
      volunteerId: 9,
      shiftId: 7,
      isAssigned: row.isAssigned,
      waitlistedAt: row.waitlistedAt,
      notes: null,
      createdAt: time,
      updatedAt: time,
    });
    expect(result).toMatchObject({ isAssigned: row.isAssigned, state: row.state });
  });
});
