import { useState } from 'react';

import { Clock, CalendarDays, Users, AlertCircle, LoaderCircle } from 'lucide-react';

import { Button } from '@/shared/components/Button';
import { useGetDashboardOperationsQuery } from '@/generated/graphql';

import { MetricCard } from '../components/MetricCard';
import { DynamicTrendChart } from '../components/DynamicTrendChart';
import { WeeklyActivityHeatmap } from './WeeklyActivityHeatmap';
import { ActivityInsights } from './ActivityInsights';
import { AttentionRequired } from './AttentionRequired';

import type { DashboardDateRange } from '../utils/dashboardDates';

import { formatNumber } from '../utils/dashboardFormatters';

interface OperationsDashboardProps {
  dateRange: DashboardDateRange;
}

const metrics = [
  {
    key: 'totalShifts',
    label: 'Total Shifts',
    title: 'Shift Activity Trend',
    description: 'Shift activity over the selected period',
    icon: Clock,
    tone: 'events',
  },
  {
    key: 'upcomingShifts',
    label: 'Upcoming Shifts',
    title: 'Upcoming Shift Trend',
    description: 'Upcoming shifts within the selected period',
    icon: CalendarDays,
    tone: 'attendance',
  },
  {
    key: 'understaffedShifts',
    label: 'Understaffed Shifts',
    title: 'Understaffed Shift Trend',
    description: 'Upcoming shifts with insufficient volunteers',
    icon: Users,
    tone: 'shifts',
  },
] as const;

type MetricKey = (typeof metrics)[number]['key'];

export function OperationsDashboard({ dateRange }: OperationsDashboardProps) {
  const [selectedMetric, setSelectedMetric] = useState<MetricKey>('totalShifts');

  const { data, loading, error, refetch } = useGetDashboardOperationsQuery({
    variables: {
      input: {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
      },
      attentionLimit: 5,
    },
    fetchPolicy: 'cache-and-network',
    notifyOnNetworkStatusChange: true,
  });

  const dashboard = data?.dashboardOperations;
  const summary = dashboard?.summary;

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
            Unable to load operations dashboard data.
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
          Loading operations data...
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {metrics.map((metric) => (
          <MetricCard
            key={metric.key}
            label={metric.label}
            value={summary ? formatNumber(summary[metric.key]) : '--'}
            icon={metric.icon}
            tone={metric.tone}
            selected={selectedMetric === metric.key}
            onClick={() => setSelectedMetric(metric.key)}
          />
        ))}
      </div>

      <DynamicTrendChart
        title={activeMetric.title}
        description={activeMetric.description}
        points={dashboard?.trends[selectedMetric].points ?? []}
        color="var(--chart-primary)"
        loading={loading}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,7fr)_minmax(0,13fr)]">
        <WeeklyActivityHeatmap data={dashboard?.weeklyActivityHeatmap ?? []} loading={loading} />

        <ActivityInsights
          data={dashboard?.weeklyActivityHeatmap ?? []}
          loading={loading}
          unavailable={Boolean(error) && !dashboard}
        />
      </div>

      <AttentionRequired
        items={dashboard?.attentionRequired.items ?? []}
        totalCount={dashboard?.attentionRequired.totalCount ?? 0}
        loading={loading}
        unavailable={Boolean(error)}
      />
    </div>
  );
}
