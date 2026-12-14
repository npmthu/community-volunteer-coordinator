import { Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

import { ChartCard } from './ChartCard';

import { formatNumber, formatPercentage } from '../utils/dashboardFormatters';

export interface DonutItem {
  name: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  title: string;
  description?: string;
  data: readonly DonutItem[];
  centerLabel?: string;
  loading?: boolean;
}

export function DonutChart({
  title,
  description,
  data,
  centerLabel = 'Total',
  loading = false,
}: DonutChartProps) {
  const total = data.reduce((sum, item) => sum + item.value, 0);

  const chartData = data
    .filter((item) => item.value > 0)
    .map((item) => ({
      ...item,
      fill: item.color,
    }));

  return (
    <ChartCard title={title} description={description}>
      <div className="grid items-center gap-3 sm:grid-cols-2">
        <div className="relative h-[230px] min-w-0">
          {total > 0 ? (
            <>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius="60%"
                    outerRadius="90%"
                    paddingAngle={chartData.length > 1 ? 3 : 0}
                    stroke="none"
                    isAnimationActive={false}
                  />

                  <Tooltip
                    formatter={(value) => {
                      if (typeof value !== 'number') {
                        return 'N/A';
                      }

                      const percentage = (value / total) * 100;

                      return `${formatNumber(value)} (${formatPercentage(percentage)})`;
                    }}
                    contentStyle={{
                      backgroundColor: 'var(--chart-tooltip)',
                      borderColor: 'var(--chart-border)',
                      color: 'var(--foreground)',
                      borderRadius: '4px',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>

              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-foreground">{formatNumber(total)}</span>

                <span className="text-xs text-muted-foreground">{centerLabel}</span>
              </div>
            </>
          ) : (
            <div
              role="status"
              className="flex h-full flex-col items-center justify-center gap-2 text-center"
            >
              <div className="flex size-36 items-center justify-center rounded-full border-[20px] border-secondary">
                <span className="text-2xl font-bold text-foreground">{loading ? '--' : '0'}</span>
              </div>

              <p className="text-xs text-muted-foreground">
                {loading ? 'Loading...' : 'No data available'}
              </p>
            </div>
          )}
        </div>

        <div className="space-y-2.5">
          {data.map((item) => (
            <div key={item.name} className="flex items-center gap-2 text-sm">
              <span
                aria-hidden="true"
                className="size-3 shrink-0 rounded-sm"
                style={{ backgroundColor: item.color }}
              />

              <span className="flex-1 text-card-foreground">{item.name}</span>

              <span className="font-semibold tabular-nums text-foreground">
                {formatNumber(item.value)}
              </span>

              <span className="w-14 text-right text-xs tabular-nums text-muted-foreground">
                {formatPercentage(total > 0 ? (item.value / total) * 100 : 0)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </ChartCard>
  );
}
