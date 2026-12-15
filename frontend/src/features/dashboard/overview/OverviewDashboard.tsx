import { UpcomingEventsTable } from './UpcomingEventsTable';
import { EventCategoryChart } from './EventCategoryChart';
import { EventStatusChart } from './EventStatusChart';
import { useState } from 'react';

import {
  CalendarDays,
  Users,
  Clock,
  ClipboardCheck,
  LoaderCircle,
  AlertCircle,
} from 'lucide-react';

import { Button } from '@/shared/components/Button';
import { useGetDashboardOverviewQuery } from '@/generated/graphql';

import { MetricCard } from '../components/MetricCard';
import { DynamicTrendChart } from '../components/DynamicTrendChart';

import type { DashboardDateRange } from '../utils/dashboardDates';

import { formatNumber, formatPercentage } from '../utils/dashboardFormatters';

interface OverviewDashboardProps {
  dateRange: DashboardDateRange;
}

const metrics = [
  {
    key: 'events',
    tone: 'events',
    label: 'Total Events',
    title: 'Event Trend',
    icon: CalendarDays,
  },
  {
    key: 'volunteers',
    tone: 'volunteers',
    label: 'Total Volunteers',
    title: 'New Volunteer Trend',
    icon: Users,
  },
  {
    key: 'shifts',
    tone: 'shifts',
    label: 'Total Shifts',
    title: 'Shift Activity Trend',
    icon: Clock,
  },
  {
    key: 'attendanceRate',
    tone: 'attendance',
    label: 'Attendance Rate',
    title: 'Attendance Rate Trend',
    icon: ClipboardCheck,
  },
] as const;

type MetricKey = (typeof metrics)[number]['key'];

export function OverviewDashboard({ dateRange }: OverviewDashboardProps) {
  const [selectedMetric, setSelectedMetric] = useState<MetricKey>('events');

  const { data, loading, error, refetch } = useGetDashboardOverviewQuery({
    variables: {
      input: {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
      },
      upcomingLimit: 5,
    },
    fetchPolicy: 'cache-and-network',
    notifyOnNetworkStatusChange: true,
  });

  const summary = data?.dashboardOverview.summary;

  const values: Record<MetricKey, string> = {
    events: summary ? formatNumber(summary.totalEvents) : '--',
    volunteers: summary ? formatNumber(summary.totalVolunteers) : '--',
    shifts: summary ? formatNumber(summary.totalShifts) : '--',
    attendanceRate: summary ? formatPercentage(summary.attendanceRate) : '--',
  };

  const activeMetric = metrics.find((metric) => metric.key === selectedMetric) ?? metrics[0];

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-destructive/30 bg-card p-4"
        >
          <div className="flex items-center gap-2 text-sm text-destructive">
            <AlertCircle size={18} />
            Unable to load dashboard data.
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => void refetch().catch(() => undefined)}
          >
            Retry
          </Button>
        </div>
      )}

      {loading && (
        <div
          role="status"
          className="flex items-center justify-end gap-2 text-xs text-muted-foreground"
        >
          <LoaderCircle size={14} className="animate-spin" />
          Loading dashboard data...
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {metrics.map((metric) => (
          <MetricCard
            key={metric.key}
            label={metric.label}
            value={values[metric.key]}
            icon={metric.icon}
            tone={metric.tone}
            selected={selectedMetric === metric.key}
            onClick={() => setSelectedMetric(metric.key)}
          />
        ))}
      </div>

      <DynamicTrendChart
        title={activeMetric.title}
        color="var(--chart-primary)"
        description={
          selectedMetric === 'volunteers'
            ? 'New volunteer registrations over the selected period'
            : 'Activity over the selected period'
        }
        points={data?.dashboardOverview.trends[selectedMetric].points ?? []}
        percentage={selectedMetric === 'attendanceRate'}
        loading={loading}
      />

      <div className="grid gap-3 lg:grid-cols-2">
        <EventStatusChart
          data={data?.dashboardOverview.eventAnalytics.statusDistribution ?? []}
          loading={loading}
        />

        <EventCategoryChart
          data={data?.dashboardOverview.eventAnalytics.categoryDistribution ?? []}
          loading={loading}
        />
      </div>

      <UpcomingEventsTable
        data={data?.dashboardOverview.upcomingEvents ?? []}
        loading={loading}
        unavailable={Boolean(error)}
      />
    </div>
  );
}
