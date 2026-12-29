import { Users } from 'lucide-react';

interface QRCheckInProgressProps {
  checkedIn: number;
  totalAssigned: number;
}

export function QRCheckInProgress({ checkedIn, totalAssigned }: QRCheckInProgressProps) {
  const percent =
    totalAssigned > 0
      ? Math.min(100, Math.max(0, Math.round((checkedIn / totalAssigned) * 100)))
      : 0;

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-primary">
        <div className="flex items-center gap-1.5">
          <Users className="size-4" aria-hidden="true" />

          <span className="text-sm font-medium">Attendance</span>
        </div>

        <span className="shrink-0 text-sm font-semibold tabular-nums">
          {checkedIn} / {totalAssigned}
        </span>
      </div>

      <div
        role="progressbar"
        aria-label="Attendance progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-1.5 w-full overflow-hidden bg-secondary"
      >
        <div
          className="h-full bg-success transition-all duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>

      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-muted-foreground">Volunteers checked in</span>

        <span className="font-medium tabular-nums text-success">{percent}%</span>
      </div>
    </section>
  );
}
