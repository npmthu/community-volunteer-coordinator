import { formatNumber, formatPercentage } from '../utils/dashboardFormatters';

interface StaffingProgressProps {
  assigned: number;
  required: number;
  rate: number | null;
}

export function StaffingProgress({ assigned, required, rate }: StaffingProgressProps) {
  const progress = rate === null ? 0 : Math.min(100, Math.max(0, rate));

  const progressColor =
    rate === null
      ? 'var(--chart-neutral)'
      : rate < 100
        ? 'var(--chart-warning)'
        : 'var(--chart-success)';

  return (
    <div className="min-w-28 space-y-1.5">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="font-medium tabular-nums text-foreground">
          {formatNumber(assigned)}/{formatNumber(required)}
        </span>

        <span
          className={`font-semibold tabular-nums ${
            rate === null
              ? 'text-muted-foreground'
              : rate < 100
                ? 'text-warning-foreground'
                : 'text-success'
          }`}
        >
          {formatPercentage(rate)}
        </span>
      </div>

      <div
        role="progressbar"
        aria-label="Staffing readiness"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={rate === null ? undefined : progress}
        aria-valuetext={rate === null ? 'No staffing quota' : `${formatPercentage(rate)} staffed`}
        className="h-1.5 overflow-hidden rounded-sm bg-secondary"
      >
        <div
          className="h-full rounded-sm transition-all"
          style={{
            width: `${progress}%`,
            backgroundColor: progressColor,
          }}
        />
      </div>

      {required > assigned && (
        <p className="text-[11px] font-medium text-warning-foreground">
          {formatNumber(required - assigned)} more needed
        </p>
      )}
    </div>
  );
}
