import { DonutChart } from '../components/DonutChart';

interface AvailabilityItem {
  status: string;
  count: number;
}

interface VolunteerAvailabilityChartProps {
  data: readonly AvailabilityItem[];
  loading?: boolean;
}

const availabilityConfig = [
  {
    status: 'AVAILABLE',
    name: 'Available',
    color: 'var(--chart-primary)',
  },
  {
    status: 'UNAVAILABLE',
    name: 'Unavailable',
    color: 'var(--chart-warning)',
  },
  {
    status: 'UNKNOWN',
    name: 'Unknown',
    color: 'var(--chart-neutral)',
  },
];

export function VolunteerAvailabilityChart({
  data,
  loading = false,
}: VolunteerAvailabilityChartProps) {
  const chartData = availabilityConfig.map((item) => ({
    name: item.name,
    color: item.color,
    value: data.find((entry) => entry.status === item.status)?.count ?? 0,
  }));

  return (
    <DonutChart
      title="Volunteer Availability"
      description="Current availability of active volunteers"
      data={chartData}
      centerLabel="Volunteers"
      loading={loading}
    />
  );
}
