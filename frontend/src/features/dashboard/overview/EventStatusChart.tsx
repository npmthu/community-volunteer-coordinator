import { DonutChart, type DonutItem } from '../components/DonutChart';

interface EventStatusItem {
  status: string;
  count: number;
}

interface EventStatusChartProps {
  data: readonly EventStatusItem[];
  loading?: boolean;
}

const statusConfig = [
  {
    status: 'UPCOMING',
    name: 'Upcoming',
    color: 'var(--chart-primary)',
  },
  {
    status: 'DRAFT',
    name: 'Draft',
    color: 'var(--chart-tertiary)',
  },
  {
    status: 'IN_PROGRESS',
    name: 'In Progress',
    color: 'var(--chart-warning)',
  },
  {
    status: 'COMPLETED',
    name: 'Completed',
    color: 'var(--metric-attendance)',
  },
  {
    status: 'CANCELLED',
    name: 'Cancelled',
    color: 'var(--chart-danger)',
  },
] as const;

export function EventStatusChart({ data, loading = false }: EventStatusChartProps) {
  const chartData: DonutItem[] = statusConfig.map((item) => ({
    name: item.name,
    value: data.find((entry) => entry.status === item.status)?.count ?? 0,
    color: item.color,
  }));

  return (
    <DonutChart
      title="Event Status Distribution"
      description="Breakdown of events by current status"
      data={chartData}
      centerLabel="Total Events"
      loading={loading}
    />
  );
}
