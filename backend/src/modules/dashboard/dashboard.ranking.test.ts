import { describe, expect, it } from 'vitest';

import { buildVolunteerRanking, paginateVolunteerRanking } from './dashboard.ranking.js';

import type { DashboardRankingRecord } from './dashboard.types.js';

function record(
  volunteerId: number,
  shiftId: number,
  eventId: number,
  attendanceStatus: DashboardRankingRecord['attendanceStatus'],
): DashboardRankingRecord {
  return {
    volunteerId,
    fullName: `Volunteer ${volunteerId}`,
    shiftId,
    eventId,
    attendanceStatus,
  };
}

describe('Volunteer Participation Ranking', () => {
  it('aggregates shifts, events and attendance rate', () => {
    const result = buildVolunteerRanking([
      record(1, 1, 10, 'PRESENT'),
      record(1, 2, 10, 'PRESENT'),
      record(1, 3, 11, 'PRESENT'),
      record(1, 4, 11, 'ABSENT'),
      record(1, 5, 12, 'PENDING'),
      record(1, 6, 12, null),
    ]);

    expect(result).toHaveLength(1);

    expect(result[0]).toMatchObject({
      rank: 1,
      volunteerId: 1,
      assignedShifts: 6,
      attendedShifts: 3,
      absentShifts: 1,
      pendingShifts: 2,
      participatedEvents: 2,
      attendanceRate: 75,
    });
  });

  it('excludes volunteers with no present shifts', () => {
    const result = buildVolunteerRanking([
      record(1, 1, 10, 'ABSENT'),
      record(2, 2, 10, 'PENDING'),
      record(3, 3, 10, null),
      record(4, 4, 10, 'PRESENT'),
    ]);

    expect(result.map((item) => item.volunteerId)).toEqual([4]);
  });

  it('ranks attended shifts before attendance rate', () => {
    const result = buildVolunteerRanking([
      record(1, 1, 10, 'PRESENT'),
      record(1, 2, 10, 'PRESENT'),
      record(1, 3, 10, 'ABSENT'),
      record(2, 4, 10, 'PRESENT'),
    ]);

    expect(result.map((item) => item.volunteerId)).toEqual([1, 2]);
  });

  it('uses attendance rate to break ties', () => {
    const result = buildVolunteerRanking([
      record(1, 1, 10, 'PRESENT'),
      record(1, 2, 10, 'ABSENT'),
      record(2, 3, 10, 'PRESENT'),
    ]);

    expect(result.map((item) => item.volunteerId)).toEqual([2, 1]);
  });

  it('uses participated events to break ties', () => {
    const result = buildVolunteerRanking([
      record(1, 1, 10, 'PRESENT'),
      record(1, 2, 10, 'PRESENT'),
      record(2, 3, 10, 'PRESENT'),
      record(2, 4, 11, 'PRESENT'),
    ]);

    expect(result.map((item) => item.volunteerId)).toEqual([2, 1]);
  });

  it('uses volunteer ID as final tie breaker', () => {
    const result = buildVolunteerRanking([
      record(3, 1, 10, 'PRESENT'),
      record(1, 2, 10, 'PRESENT'),
      record(2, 3, 10, 'PRESENT'),
    ]);

    expect(result.map((item) => item.volunteerId)).toEqual([1, 2, 3]);
  });

  it('preserves global rank and top three when searching', () => {
    const ranked = buildVolunteerRanking([
      record(1, 1, 10, 'PRESENT'),
      record(2, 2, 10, 'PRESENT'),
      record(3, 3, 10, 'PRESENT'),
      record(4, 4, 10, 'PRESENT'),
    ]);

    const result = paginateVolunteerRanking(ranked, 'volunteer 4', 1, 10);

    expect(result.topThree.map((item) => item.rank)).toEqual([1, 2, 3]);

    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.rank).toBe(4);
    expect(result.totalCount).toBe(1);
  });

  it('paginates without changing rank', () => {
    const ranked = buildVolunteerRanking([
      record(1, 1, 10, 'PRESENT'),
      record(2, 2, 10, 'PRESENT'),
      record(3, 3, 10, 'PRESENT'),
    ]);

    const result = paginateVolunteerRanking(ranked, '', 2, 2);

    expect(result.totalPages).toBe(2);
    expect(result.totalCount).toBe(3);
    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.rank).toBe(3);
  });

  it('returns empty ranking for empty data', () => {
    const result = paginateVolunteerRanking(buildVolunteerRanking([]), '', 1, 10);

    expect(result.topThree).toEqual([]);
    expect(result.items).toEqual([]);
    expect(result.totalCount).toBe(0);
    expect(result.totalPages).toBe(0);
  });
});
