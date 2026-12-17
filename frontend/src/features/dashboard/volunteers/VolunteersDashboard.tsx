import { useState } from 'react';

import { Users, ClipboardList, UserCheck, AlertCircle, LoaderCircle } from 'lucide-react';

import { Button } from '@/shared/components/Button';

import { useGetDashboardVolunteersQuery } from '@/generated/graphql';

import { MetricCard } from '../components/MetricCard';
import { DynamicTrendChart } from '../components/DynamicTrendChart';
import { VolunteerAvailabilityChart } from './VolunteerAvailabilityChart';
import { SkillsDistributionChart } from './SkillsDistributionChart';
import { VolunteerRanking } from './VolunteerRanking';

import type { DashboardDateRange } from '../utils/dashboardDates';

import { formatNumber } from '../utils/dashboardFormatters';

interface VolunteersDashboardProps {
  dateRange: DashboardDateRange;
}

const metrics = [
  {
    key: 'totalVolunteers',
    trendKey: 'newVolunteers',
    label: 'Total Volunteers',
    title: 'New Volunteer Trend',
    description: 'New volunteer registrations over the selected period',
    icon: Users,
    tone: 'volunteers',
  },
  {
    key: 'assignedVolunteers',
    trendKey: 'assignedVolunteers',
    label: 'Assigned Volunteers',
    title: 'Volunteer Assignment Trend',
    description: 'Volunteers assigned to shifts over the selected period',
    icon: ClipboardList,
    tone: 'shifts',
  },
  {
    key: 'attendedVolunteers',
    trendKey: 'attendedVolunteers',
    label: 'Attended Volunteers',
    title: 'Volunteer Participation Trend',
    description: 'Volunteers attending shifts over the selected period',
    icon: UserCheck,
    tone: 'attendance',
  },
] as const;

type MetricKey = (typeof metrics)[number]['key'];

export function VolunteersDashboard({ dateRange }: VolunteersDashboardProps) {
  const [selectedMetric, setSelectedMetric] = useState<MetricKey>('totalVolunteers');

  const { data, loading, error, refetch } = useGetDashboardVolunteersQuery({
    variables: {
      input: {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
      },
    },
    fetchPolicy: 'cache-and-network',
    notifyOnNetworkStatusChange: true,
  });

  const dashboard = data?.dashboardVolunteers;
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
            Unable to load volunteer dashboard data.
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
          Loading volunteer data...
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
        points={dashboard?.trends[activeMetric.trendKey].points ?? []}
        color="var(--chart-primary)"
        loading={loading}
      />

      <div className="grid gap-3 lg:grid-cols-2">
        <VolunteerAvailabilityChart data={dashboard?.availability ?? []} loading={loading} />

        <SkillsDistributionChart
          data={dashboard?.skillsDistribution ?? []}
          totalVolunteers={summary?.totalVolunteers ?? 0}
          loading={loading}
        />
      </div>

      <VolunteerRanking dateRange={dateRange} />
    </div>
  );
}
