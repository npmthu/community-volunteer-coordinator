import { ChartCard } from '../components/ChartCard';
import { categoryColors } from '../utils/dashboardColors';

import { formatNumber, formatPercentage } from '../utils/dashboardFormatters';

interface EventCategoryItem {
  categoryId: number;
  categoryName: string;
  count: number;
}

interface EventCategoryChartProps {
  data: readonly EventCategoryItem[];
  loading?: boolean;
}

export function EventCategoryChart({ data, loading = false }: EventCategoryChartProps) {
  const items = [...data].sort(
    (a, b) => b.count - a.count || a.categoryName.localeCompare(b.categoryName),
  );

  const total = items.reduce((sum, item) => sum + item.count, 0);

  return (
    <ChartCard title="Events by Category" description="Distribution of events by category">
      {total === 0 ? (
        <div
          role="status"
          className="flex min-h-52 items-center justify-center text-sm text-muted-foreground"
        >
          {loading ? 'Loading chart data...' : 'No data available for the selected period.'}
        </div>
      ) : (
        <div className="flex min-h-[230px] max-h-80 flex-col justify-center gap-5 overflow-y-auto px-1 py-3">
          {items.map((item, index) => {
            const percentage = (item.count / total) * 100;

            return (
              <div key={item.categoryId} className="space-y-2">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="font-medium text-foreground">{item.categoryName}</span>

                  <div className="flex shrink-0 items-center gap-3 tabular-nums">
                    <span className="font-semibold text-foreground">
                      {formatNumber(item.count)}
                    </span>

                    <span className="w-14 text-right text-muted-foreground">
                      {formatPercentage(percentage)}
                    </span>
                  </div>
                </div>

                <div
                  role="progressbar"
                  aria-label={item.categoryName}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={percentage}
                  className="h-3 overflow-hidden rounded-sm bg-muted"
                >
                  <div
                    className="h-full rounded-sm"
                    style={{
                      width: `${percentage}%`,
                      backgroundColor: categoryColors[index % categoryColors.length],
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ChartCard>
  );
}
