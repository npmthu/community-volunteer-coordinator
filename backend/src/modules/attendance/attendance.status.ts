import type { AttendanceStatus } from '@prisma/client';
import { shiftEndInstant, type DbShiftTime } from '../shifts/shifts.time.js';

export function resolveAttendanceStatus(
  recordedStatus: AttendanceStatus | null | undefined,
  shift: DbShiftTime,
  now: Date,
): AttendanceStatus {
  if (recordedStatus != null) {
    return recordedStatus;
  }

  return now >= shiftEndInstant(shift) ? 'ABSENT' : 'PENDING';
}
