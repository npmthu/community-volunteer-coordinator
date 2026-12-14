import { CalendarDays, Clock, Layers, TrendingUp } from 'lucide-react';

import { ChartCard } from '../components/ChartCard';
import { formatNumber, formatPercentage } from '../utils/dashboardFormatters';

import type { HeatmapItem } from './WeeklyActivityHeatmap';

interface ActivityInsightsProps {
  data: readonly HeatmapItem[];
  loading?: boolean;
  unavailable?: boolean;
}

function formatLabel(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}

function getPeak(totals: Map<string, number>) {
  const count = Math.max(0, ...totals.values());

  const labels =
    count > 0
      ? [...totals.entries()]
          .filter(([, value]) => value === count)
          .map(([key]) => formatLabel(key))
      : [];

  return {
    label: labels.join(' / ') || '--',
    count,
    tied: labels.length > 1,
  };
}

export function ActivityInsights({
  data,
  loading = false,
  unavailable = false,
}: ActivityInsightsProps) {
  const dayTotals = new Map<string, number>();
  const slotTotals = new Map<string, number>();

  let totalShifts = 0;

  for (const item of data) {
    totalShifts += item.count;

    dayTotals.set(item.dayOfWeek, (dayTotals.get(item.dayOfWeek) ?? 0) + item.count);

    slotTotals.set(item.timeSlot, (slotTotals.get(item.timeSlot) ?? 0) + item.count);
  }

  const activeDays = [...dayTotals.values()].filter((count) => count > 0).length;

  const insights = [
    {
      title: 'Busiest Day',
      icon: TrendingUp,
      color: 'var(--chart-secondary)',
      track: 'var(--heatmap-empty)',
      ...getPeak(dayTotals),
    },
    {
      title: 'Peak Time Slot',
      icon: Clock,
      color: 'var(--metric-attendance)',
      track: 'var(--metric-attendance-soft)',
      ...getPeak(slotTotals),
    },
  ];

  return (
    <ChartCard title="Activity Insights" description="Highlights for the selected period">
      {unavailable || data.length === 0 ? (
        <div
          role="status"
          className="flex min-h-36 items-center justify-center text-sm text-muted-foreground"
        >
          {unavailable
            ? 'Unable to load activity insights'
            : loading
              ? 'Loading activity insights...'
              : 'No activity data available'}
        </div>
      ) : (
        <div className="space-y-4 border-t border-border pt-4" aria-busy={loading}>
          <div className="grid grid-cols-2 divide-x divide-border border-b border-border pb-4">
            <div className="min-w-0 pr-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Layers size={14} className="shrink-0 text-primary" />
                Total Shifts
              </div>

              <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums text-primary">
                {formatNumber(totalShifts)}
              </p>
            </div>

            <div className="min-w-0 pl-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <CalendarDays size={14} className="shrink-0 text-[var(--metric-attendance)]" />
                Active Weekdays
              </div>

              <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums text-[var(--metric-attendance)]">
                {activeDays}
                <span className="ml-1 text-base font-normal text-muted-foreground">/7</span>
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {insights.map((insight) => {
              const Icon = insight.icon;
              const percentage = totalShifts > 0 ? (insight.count / totalShifts) * 100 : null;

              return (
                <div key={insight.title} className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Icon size={14} className="shrink-0" style={{ color: insight.color }} />
                      {insight.title}
                    </div>

                    <span
                      className="shrink-0 text-xs font-semibold tabular-nums"
                      style={{ color: insight.color }}
                    >
                      {formatPercentage(percentage)}
                      {insight.tied ? ' each' : ''}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <p
                      className="min-w-0 break-words text-sm font-semibold"
                      style={{ color: insight.color }}
                    >
                      {insight.label}
                    </p>

                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatNumber(insight.count)} {insight.count === 1 ? 'shift' : 'shifts'}
                      {insight.tied ? ' each' : ''}
                    </span>
                  </div>

                  <div
                    role="progressbar"
                    aria-label={insight.title}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percentage ?? undefined}
                    aria-valuetext={
                      percentage === null
                        ? 'No shift activity'
                        : `${formatPercentage(percentage)}${insight.tied ? ' each' : ''}`
                    }
                    className="h-1.5 overflow-hidden rounded-full"
                    style={{
                      backgroundColor: insight.track,
                    }}
                  >
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${percentage ?? 0}%`,
                        backgroundColor: insight.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </ChartCard>
  );
}
