import type {
  DashboardRankingRecord,
  DashboardRankingItem,
  DashboardRankingResult,
} from './dashboard.types.js';

import { calculateAttendanceRate } from './dashboard.time.js';

interface VolunteerAccumulator {
  volunteerId: number;
  fullName: string;
  assignedShifts: number;
  attendedShifts: number;
  absentShifts: number;
  pendingShifts: number;
  eventIds: Set<number>;
}

export function buildVolunteerRanking(records: DashboardRankingRecord[]): DashboardRankingItem[] {
  const volunteers = new Map<number, VolunteerAccumulator>();

  for (const record of records) {
    let volunteer = volunteers.get(record.volunteerId);

    if (!volunteer) {
      volunteer = {
        volunteerId: record.volunteerId,
        fullName: record.fullName,
        assignedShifts: 0,
        attendedShifts: 0,
        absentShifts: 0,
        pendingShifts: 0,
        eventIds: new Set<number>(),
      };

      volunteers.set(record.volunteerId, volunteer);
    }

    volunteer.assignedShifts++;

    switch (record.attendanceStatus) {
      case 'PRESENT':
        volunteer.attendedShifts++;
        volunteer.eventIds.add(record.eventId);
        break;

      case 'ABSENT':
        volunteer.absentShifts++;
        break;

      default:
        volunteer.pendingShifts++;
        break;
    }
  }

  const items: DashboardRankingItem[] = Array.from(volunteers.values())
    .filter((volunteer) => volunteer.attendedShifts > 0)
    .map((volunteer) => ({
      rank: 0,
      volunteerId: volunteer.volunteerId,
      fullName: volunteer.fullName,
      assignedShifts: volunteer.assignedShifts,
      attendedShifts: volunteer.attendedShifts,
      absentShifts: volunteer.absentShifts,
      pendingShifts: volunteer.pendingShifts,
      participatedEvents: volunteer.eventIds.size,
      attendanceRate: calculateAttendanceRate(volunteer.attendedShifts, volunteer.absentShifts),
    }));

  items.sort((a, b) => {
    return (
      b.attendedShifts - a.attendedShifts ||
      (b.attendanceRate ?? -1) - (a.attendanceRate ?? -1) ||
      b.participatedEvents - a.participatedEvents ||
      a.volunteerId - b.volunteerId
    );
  });

  return items.map((item, index) => ({
    ...item,
    rank: index + 1,
  }));
}

export function paginateVolunteerRanking(
  ranked: DashboardRankingItem[],
  search: string,
  page: number,
  pageSize: number,
): DashboardRankingResult {
  const topThree = ranked.slice(0, 3);

  const keyword = search.trim().toLowerCase();

  const filtered = ranked.filter((item) => item.fullName.toLowerCase().includes(keyword));

  const totalCount = filtered.length;
  const totalPages = Math.ceil(totalCount / pageSize);
  const offset = (page - 1) * pageSize;

  return {
    topThree,
    items: filtered.slice(offset, offset + pageSize),
    totalCount,
    totalPages,
    page,
    pageSize,
  };
}
