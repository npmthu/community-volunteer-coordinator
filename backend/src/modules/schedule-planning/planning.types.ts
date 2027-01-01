import type { DbShiftTime } from '../shifts/shifts.time.js';

export interface PlanShift extends DbShiftTime {
  id: number;
  shiftName: string;
  quota: number;
  requiredSkills: { id: number; name: string }[];
  expRequired: boolean;
}

export interface PlanVolunteer {
  id: number;
  fullName: string;
  active: boolean;
  skillIds: number[];
  attendedCount: number;
  // Assigned shifts only. Other events contribute times, never roster details.
  assignments: (DbShiftTime & { id: number })[];
}

export interface WaitlistCandidate extends PlanVolunteer {
  shiftId: number;
  waitlistedAt: Date;
}
