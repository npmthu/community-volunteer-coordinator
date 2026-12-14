export function toDbDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function fromDbDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}

export function toDbTime(value: string): Date {
  return new Date(`1970-01-01T${value}:00.000Z`);
}

export function fromDbTime(value: Date): string {
  return value.toISOString().slice(11, 16);
}

export interface DbShiftTime {
  shiftDate: Date;
  startTime: Date;
  endTime: Date;
}

function shiftTimeInstant(shiftDate: Date, time: Date): Date {
  const utcWallClock = Date.UTC(
    shiftDate.getUTCFullYear(),
    shiftDate.getUTCMonth(),
    shiftDate.getUTCDate(),
    time.getUTCHours(),
    time.getUTCMinutes(),
    time.getUTCSeconds(),
    time.getUTCMilliseconds(),
  );
  return new Date(utcWallClock - 7 * 60 * 60 * 1000);
}

export function shiftStartInstant(shift: DbShiftTime): Date {
  return shiftTimeInstant(shift.shiftDate, shift.startTime);
}

export function shiftEndInstant(shift: DbShiftTime): Date {
  return shiftTimeInstant(shift.shiftDate, shift.endTime);
}

export function overlaps(a: DbShiftTime, b: DbShiftTime): boolean {
  return shiftStartInstant(a) < shiftEndInstant(b) && shiftStartInstant(b) < shiftEndInstant(a);
}
