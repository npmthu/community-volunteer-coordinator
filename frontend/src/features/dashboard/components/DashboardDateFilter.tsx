import { useState } from 'react';
import { CalendarDays } from 'lucide-react';

import { Button } from '@/shared/components/Button';
import { DateRangePicker } from '@/shared/components/DateRangePicker';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/Select';

import {
  DASHBOARD_PERIODS,
  formatDashboardDate,
  isValidDashboardRange,
  type DashboardDateRange,
  type DashboardPeriod,
} from '../utils/dashboardDates';

interface DashboardDateFilterProps {
  period: DashboardPeriod;
  dateRange: DashboardDateRange;
  onPeriodChange: (period: DashboardPeriod) => void;
  onCustomRangeChange: (range: DashboardDateRange) => void;
}

interface DateSelection {
  from?: Date;
  to?: Date;
}

function parseDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);

  return new Date(year, month - 1, day);
}

function toDateSelection(range: DashboardDateRange): DateSelection {
  return {
    from: parseDate(range.startDate),
    to: parseDate(range.endDate),
  };
}

export function DashboardDateFilter({
  period,
  dateRange,
  onPeriodChange,
  onCustomRangeChange,
}: DashboardDateFilterProps) {
  const [draft, setDraft] = useState<DateSelection>(() => toDateSelection(dateRange));

  const customRange =
    draft.from && draft.to
      ? {
          startDate: formatDashboardDate(draft.from),
          endDate: formatDashboardDate(draft.to),
        }
      : null;

  const valid = customRange !== null && isValidDashboardRange(customRange);

  function handlePeriodChange(value: string) {
    const nextPeriod = value as DashboardPeriod;

    if (nextPeriod === 'CUSTOM') {
      setDraft(toDateSelection(dateRange));
    }

    onPeriodChange(nextPeriod);
  }

  function handleApply() {
    if (customRange && valid) {
      onCustomRangeChange(customRange);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <Select value={period} onValueChange={handlePeriodChange}>
        <SelectTrigger
          aria-label="Dashboard date range"
          className="w-[180px] rounded-sm bg-card text-foreground"
        >
          <div className="flex items-center gap-2">
            <CalendarDays size={16} className="shrink-0 text-primary" />

            <SelectValue placeholder="Select period" />
          </div>
        </SelectTrigger>

        <SelectContent className="coordinator-theme">
          {DASHBOARD_PERIODS.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {period === 'ALL_TIME' && (
        <p className="text-xs text-muted-foreground">
          {dateRange.startDate} to {dateRange.endDate}
        </p>
      )}

      {period === 'CUSTOM' && (
        <div className="flex flex-wrap items-center gap-2 rounded-sm border border-border bg-card p-3">
          <DateRangePicker
            value={draft}
            onChange={(range) => setDraft(range ?? {})}
            className="w-full sm:w-[280px]"
          />

          <Button type="button" disabled={!valid} onClick={handleApply} className="rounded-sm">
            Apply
          </Button>
        </div>
      )}
    </div>
  );
}
