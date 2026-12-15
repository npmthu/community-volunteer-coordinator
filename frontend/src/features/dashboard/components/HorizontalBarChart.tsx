import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  LabelList,
} from 'recharts';

import { ChartCard } from './ChartCard';
import { categoryColors } from '../utils/dashboardColors';
import { formatNumber } from '../utils/dashboardFormatters';

export interface HorizontalBarItem {
  name: string;
  value: number;
}

interface HorizontalBarChartProps {
  title: string;
  description?: string;
  data: readonly HorizontalBarItem[];
  loading?: boolean;
  valueLabel?: string;
}

export function HorizontalBarChart({
  title,
  description,
  data,
  loading = false,
  valueLabel = 'Count',
}: HorizontalBarChartProps) {
  const sortedData = [...data].sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));

  const chartData = sortedData.map((item, index) => ({
    ...item,
    fill: categoryColors[index % categoryColors.length],
  }));

  const hasData = chartData.some((item) => item.value > 0);

  const maxValue = Math.max(1, ...chartData.map((item) => item.value));

  const chartHeight = Math.max(230, chartData.length * 38 + 30);

  return (
    <ChartCard title={title} description={description}>
      {!hasData ? (
        <div
          role="status"
          className="flex min-h-60 items-center justify-center text-sm text-muted-foreground"
        >
          {loading ? 'Loading chart data...' : 'No data available for the selected period.'}
        </div>
      ) : (
        <div className="max-h-[320px] min-w-0 overflow-x-hidden overflow-y-auto">
          <div className="w-full min-w-0" style={{ height: chartHeight }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{
                  top: 8,
                  right: 35,
                  left: 0,
                  bottom: 8,
                }}
                barCategoryGap="30%"
              >
                <CartesianGrid
                  horizontal={false}
                  stroke="var(--chart-grid)"
                  strokeDasharray="4 4"
                />

                <XAxis
                  type="number"
                  allowDecimals={false}
                  domain={[0, maxValue]}
                  tickCount={Math.min(5, maxValue + 1)}
                  axisLine={false}
                  tickLine={false}
                  tick={{
                    fill: 'var(--chart-text)',
                    fontSize: 11,
                  }}
                />

                <YAxis
                  type="category"
                  dataKey="name"
                  width={110}
                  axisLine={false}
                  tickLine={false}
                  tick={{
                    fill: 'var(--chart-text)',
                    fontSize: 11,
                  }}
                  tickFormatter={(value: string) =>
                    value.length > 17 ? `${value.slice(0, 15)}...` : value
                  }
                />

                <Tooltip
                  cursor={{
                    fill: 'var(--muted)',
                  }}
                  formatter={(value) => (typeof value === 'number' ? formatNumber(value) : 'N/A')}
                  contentStyle={{
                    backgroundColor: 'var(--chart-tooltip)',
                    borderColor: 'var(--chart-border)',
                    color: 'var(--foreground)',
                    borderRadius: '4px',
                    fontSize: '12px',
                  }}
                  itemStyle={{
                    color: 'var(--chart-primary)',
                  }}
                />

                <Bar
                  dataKey="value"
                  name={valueLabel}
                  fill="var(--chart-primary)"
                  radius={[0, 3, 3, 0]}
                  maxBarSize={22}
                  isAnimationActive={false}
                >
                  <LabelList
                    dataKey="value"
                    position="right"
                    fill="var(--chart-text)"
                    fontSize={11}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </ChartCard>
  );
}
