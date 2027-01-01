import type { AttendanceStatus } from '../../generated/resolver-types.js';

export interface AttendanceFilter {
  shiftId?: number | null;
  volunteerId?: number | null;
  status?: AttendanceStatus | null;
  coordinatorId?: number;
}
