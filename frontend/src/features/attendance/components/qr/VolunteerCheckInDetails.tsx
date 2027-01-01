import { CalendarDays, CheckCircle2, Clock } from 'lucide-react';
import type { CheckInWithQrMutation } from '@/generated/graphql';

type CheckInAttendance = CheckInWithQrMutation['checkInWithQR'];

interface VolunteerCheckInDetailsProps {
  attendance: CheckInAttendance;
}

function formatShiftDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function formatShiftTime(value: string) {
  const match = value.match(/(?:^|T)((?:[01]\d|2[0-3]):[0-5]\d)(?=:|$)/);

  return match?.[1] ?? 'Not available';
}

function formatCheckInTime(value: string | null) {
  if (!value) {
    return 'Not available';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Not available';
  }

  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(date);
}

export function VolunteerCheckInDetails({ attendance }: VolunteerCheckInDetailsProps) {
  const { shift, checkinTime } = attendance;

  return (
    <div className="space-y-4">
      {shift && (
        <>
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">Shift details</p>

            <h2 className="break-words text-lg font-semibold text-foreground">{shift.shiftName}</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 min-[360px]:grid-cols-2">
            <div className="flex items-start gap-2">
              <CalendarDays className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />

              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Shift date</p>
                <p className="text-sm font-medium">{formatShiftDate(shift.shiftDate)}</p>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <Clock className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />

              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Shift time</p>
                <p className="text-sm font-medium">
                  {formatShiftTime(shift.startTime)} &ndash; {formatShiftTime(shift.endTime)}
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-border" />
        </>
      )}

      <div className="rounded-sm bg-success-soft p-4 text-success">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium">Recorded check-in</p>

          <div className="flex items-center gap-1.5 text-sm font-medium">
            <CheckCircle2 className="size-4" aria-hidden="true" />
            Present
          </div>
        </div>

        <p className="mt-2 text-2xl font-semibold tabular-nums">{formatCheckInTime(checkinTime)}</p>
      </div>
    </div>
  );
}
