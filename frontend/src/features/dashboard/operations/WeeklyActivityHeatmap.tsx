import { ChartCard } from '../components/ChartCard';
import { formatNumber } from '../utils/dashboardFormatters';

interface HeatmapItem {
  dayOfWeek: string;
  timeSlot: string;
  count: number;
}

interface WeeklyActivityHeatmapProps {
  data: readonly HeatmapItem[];
  loading?: boolean;
}

const days = [
  { key: 'MONDAY', label: 'Mon', name: 'Monday' },
  { key: 'TUESDAY', label: 'Tue', name: 'Tuesday' },
  { key: 'WEDNESDAY', label: 'Wed', name: 'Wednesday' },
  { key: 'THURSDAY', label: 'Thu', name: 'Thursday' },
  { key: 'FRIDAY', label: 'Fri', name: 'Friday' },
  { key: 'SATURDAY', label: 'Sat', name: 'Saturday' },
  { key: 'SUNDAY', label: 'Sun', name: 'Sunday' },
] as const;

const timeSlots = [
  {
    key: 'MORNING',
    label: 'Morning',
    time: '00:00 - 12:00',
  },
  {
    key: 'AFTERNOON',
    label: 'Afternoon',
    time: '12:00 - 18:00',
  },
  {
    key: 'EVENING',
    label: 'Evening',
    time: '18:00 - 24:00',
  },
] as const;

const heatmapColors = [
  'var(--heatmap-empty)',
  'var(--heatmap-low)',
  'var(--heatmap-medium)',
  'var(--heatmap-high)',
  'var(--heatmap-peak)',
];

function getIntensity(count: number, maxCount: number) {
  if (count === 0 || maxCount === 0) {
    return 0;
  }

  return Math.min(4, Math.max(1, Math.ceil((count / maxCount) * 4)));
}

export function WeeklyActivityHeatmap({ data, loading = false }: WeeklyActivityHeatmapProps) {
  const maxCount = Math.max(0, ...data.map((item) => item.count));

  const countMap = new Map(data.map((item) => [`${item.dayOfWeek}:${item.timeSlot}`, item.count]));

  return (
    <ChartCard
      title="Weekly Activity Heatmap"
      description="Shift distribution by day and time slot"
    >
      {data.length === 0 ? (
        <div
          role="status"
          className="flex min-h-52 items-center justify-center text-sm text-muted-foreground"
        >
          {loading ? 'Loading shift activity...' : 'No shift activity data available'}
        </div>
      ) : (
        <div className="space-y-4" aria-busy={loading}>
          <div className="overflow-x-auto pb-1">
            <table className="w-full min-w-[620px] table-fixed border-separate border-spacing-1.5">
              <thead>
                <tr>
                  <th className="w-28" />

                  {days.map((day) => (
                    <th
                      key={day.key}
                      scope="col"
                      className="pb-2 text-center text-xs font-semibold text-muted-foreground"
                    >
                      {day.label}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {timeSlots.map((slot) => (
                  <tr key={slot.key}>
                    <th scope="row" className="pr-2 text-left font-normal">
                      <p className="text-sm font-semibold text-foreground">{slot.label}</p>

                      <p className="mt-1 whitespace-nowrap text-[10px] text-muted-foreground">
                        {slot.time}
                      </p>
                    </th>

                    {days.map((day) => {
                      const count = countMap.get(`${day.key}:${slot.key}`) ?? 0;

                      const intensity = getIntensity(count, maxCount);

                      const tooltip = `${day.name}, ${slot.label}: ${formatNumber(count)} ${count === 1 ? 'shift' : 'shifts'}`;

                      return (
                        <td
                          key={day.key}
                          title={tooltip}
                          aria-label={tooltip}
                          className="h-16 rounded-sm text-center transition-colors hover:outline-2 hover:outline-ring"
                          style={{
                            backgroundColor: heatmapColors[intensity],
                            color:
                              intensity >= 3 ? 'var(--primary-foreground)' : 'var(--foreground)',
                          }}
                        >
                          <span className="text-sm font-semibold tabular-nums">
                            {formatNumber(count)}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <span className="text-xs text-muted-foreground">Less activity</span>

            <div className="flex items-center gap-1">
              {heatmapColors.map((color, index) => (
                <span
                  key={color}
                  title={index === 0 ? 'No shifts' : `Activity level ${index}`}
                  className="size-4 rounded-sm"
                  style={{
                    backgroundColor: color,
                  }}
                />
              ))}
            </div>

            <span className="text-xs text-muted-foreground">More activity</span>
          </div>
        </div>
      )}
    </ChartCard>
  );
}
