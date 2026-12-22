import { AlertTriangle, ArrowRight, CalendarDays, Clock, CheckCircle } from 'lucide-react';

import { Link } from 'react-router-dom';

import { Button } from '@/shared/components/Button';

import { ChartCard } from '../components/ChartCard';
import { StaffingProgress } from '../components/StaffingProgress';
import { formatNumber } from '../utils/dashboardFormatters';

interface AttentionItem {
  shiftId: number;
  eventId: number;
  eventTitle: string;
  shiftName: string;
  shiftDate: string;
  startTime: string;
  endTime: string;
  quota: number;
  assignedCount: number;
  missingCount: number;
  staffingRate: number | null;
}

interface AttentionRequiredProps {
  items: readonly AttentionItem[];
  totalCount: number;
  loading?: boolean;
  unavailable?: boolean;
}

function formatShiftDate(value: string) {
  const date = new Date(`${value.slice(0, 10)}T00:00:00Z`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function formatShiftTime(value: string) {
  return value.slice(0, 5);
}

export function AttentionRequired({
  items,
  totalCount,
  loading = false,
  unavailable = false,
}: AttentionRequiredProps) {
  return (
    <ChartCard
      title="Attention Required"
      description="Upcoming shifts that need more volunteers"
      action={
        !unavailable && totalCount > 0 ? (
          <div className="flex items-center gap-2 rounded-sm bg-warning-soft px-3 py-2 text-xs font-semibold text-warning-foreground">
            <AlertTriangle size={15} />
            {formatNumber(totalCount)} understaffed {totalCount === 1 ? 'shift' : 'shifts'}
          </div>
        ) : undefined
      }
    >
      {unavailable ? (
        <div
          role="status"
          className="flex min-h-36 items-center justify-center text-sm text-muted-foreground"
        >
          Unable to load staffing alerts.
        </div>
      ) : items.length === 0 ? (
        <div
          role="status"
          className="flex min-h-36 flex-col items-center justify-center gap-2 text-center"
        >
          {!loading && (
            <div className="flex size-12 items-center justify-center rounded-sm bg-success-soft text-success">
              <CheckCircle size={26} strokeWidth={1.7} />
            </div>
          )}

          <p className="text-sm font-semibold text-foreground">
            {loading ? 'Loading staffing alerts...' : 'No understaffed shifts'}
          </p>

          {!loading && (
            <p className="text-xs text-muted-foreground">
              No upcoming shifts require additional volunteers within the selected period.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-3" aria-busy={loading}>
          {items.map((item) => (
            <article key={item.shiftId} className="rounded-sm border border-border bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-foreground">{item.eventTitle}</h3>

                  <p className="mt-1 text-xs text-muted-foreground">{item.shiftName}</p>
                </div>

                <span className="shrink-0 rounded-sm bg-warning-soft px-2.5 py-1.5 text-xs font-semibold tabular-nums text-warning-foreground">
                  {formatNumber(item.missingCount)} more needed
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <CalendarDays size={14} />

                  {formatShiftDate(item.shiftDate)}
                </div>

                <div className="flex items-center gap-1.5">
                  <Clock size={14} />

                  {formatShiftTime(item.startTime)}
                  {' - '}
                  {formatShiftTime(item.endTime)}
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-4 border-t border-border pt-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <p className="mb-2 text-xs font-medium text-muted-foreground">
                    Volunteer staffing
                  </p>

                  <StaffingProgress
                    assigned={item.assignedCount}
                    required={item.quota}
                    rate={item.staffingRate}
                  />
                </div>

                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="shrink-0 self-end rounded-sm sm:self-center"
                >
                  <Link to={`/coordinator/events/${item.eventId}`}>
                    View Event
                    <ArrowRight size={15} />
                  </Link>
                </Button>
              </div>
            </article>
          ))}

          {totalCount > items.length && (
            <p className="text-right text-xs text-muted-foreground">
              Showing {formatNumber(items.length)} of {formatNumber(totalCount)} understaffed shifts
            </p>
          )}
        </div>
      )}
    </ChartCard>
  );
}
