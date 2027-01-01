import { useState } from 'react';
import { CalendarDays } from 'lucide-react';

import { DateRangeFilter } from '@/shared/components/filter';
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

  function handlePeriodChange(value: string) {
    const nextPeriod = value as DashboardPeriod;

    if (nextPeriod === 'CUSTOM') {
      setDraft(toDateSelection(dateRange));
    }

    onPeriodChange(nextPeriod);
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <Select value={period} onValueChange={handlePeriodChange}>
        <SelectTrigger
          style={{ fontFamily: '"Plus Jakarta Sans", sans-serif', fontSize: '14px' }}
          aria-label="Dashboard date range"
          className="!h-11 w-[180px] !rounded-full border-[#c6d1c9] bg-white/[0.72] px-4 text-[14px] font-normal text-[#3d552c] backdrop-blur-[6px]"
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
        <DateRangeFilter
          placeholder="Date"
          value={draft}
          onChange={(range) => {
            const next = range ?? {};
            setDraft(next);
            if (next.from && next.to && next.from <= next.to) {
              onCustomRangeChange({
                startDate: formatDashboardDate(next.from),
                endDate: formatDashboardDate(next.to),
              });
            }
          }}
          className="w-full sm:min-w-[200px] sm:w-auto"
        />
      )}
    </div>
  );
}
