import { useId } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { ChartCard } from './ChartCard';
import { formatNumber, formatPercentage } from '../utils/dashboardFormatters';

interface TrendPoint {
  key: string;
  label: string;
  startDate: string;
  endDate: string;
  value: number | null;
}

interface DynamicTrendChartProps {
  title: string;
  description?: string;
  points: readonly TrendPoint[];
  percentage?: boolean;
  color?: string;
  loading?: boolean;
}

export function DynamicTrendChart({
  title,
  description,
  points,
  percentage = false,
  color = 'var(--chart-primary)',
  loading = false,
}: DynamicTrendChartProps) {
  const gradientId = `trend-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const hasData = points.some((point) => point.value !== null);

  const formatValue = (value: number) =>
    percentage ? formatPercentage(value) : formatNumber(value);

  const maxValue = Math.max(1, ...points.map((point) => point.value ?? 0));

  const chartData = points.map((point, index) => ({
    ...point,
    isolated:
      point.value !== null &&
      (index === 0 || points[index - 1].value === null) &&
      (index === points.length - 1 || points[index + 1].value === null),
  }));

  return (
    <ChartCard title={title} description={description}>
      {!hasData ? (
        <div
          role="status"
          className="flex min-h-52 items-center justify-center text-sm text-muted-foreground"
        >
          {loading ? 'Loading chart data...' : 'No data available for the selected period.'}
        </div>
      ) : (
        <div className="h-[210px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{
                top: 10,
                right: 16,
                left: 0,
                bottom: 5,
              }}
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.5} />
                  <stop offset="100%" stopColor={color} stopOpacity={0.06} />
                </linearGradient>
              </defs>

              <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="4 4" />

              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{
                  fill: 'var(--chart-text)',
                  fontSize: 12,
                }}
                tickMargin={10}
                minTickGap={24}
              />

              <YAxis
                axisLine={false}
                tickLine={false}
                allowDecimals={percentage}
                domain={percentage ? [0, 100] : [0, maxValue]}
                tickCount={percentage ? 5 : Math.min(5, maxValue + 1)}
                tickFormatter={formatValue}
                tick={{
                  fill: 'var(--chart-text)',
                  fontSize: 12,
                }}
                width={60}
              />

              <Tooltip
                formatter={(value) => (typeof value === 'number' ? formatValue(value) : 'N/A')}
                contentStyle={{
                  backgroundColor: 'var(--chart-tooltip)',
                  borderColor: 'var(--chart-border)',
                  color: 'var(--foreground)',
                  borderRadius: '4px',
                  fontSize: '12px',
                }}
                labelStyle={{
                  color: 'var(--foreground)',
                  fontWeight: 600,
                }}
                itemStyle={{
                  color,
                }}
              />

              <Area
                type="monotone"
                dataKey="value"
                name={title}
                stroke={color}
                strokeWidth={2.2}
                fill={`url(#${gradientId})`}
                connectNulls={false}
                dot={({ cx, cy, payload }) =>
                  (payload?.isolated || payload?.value > 0) &&
                  typeof cx === 'number' &&
                  typeof cy === 'number' ? (
                    <circle key={payload.key} cx={cx} cy={cy} r={3} fill={color} />
                  ) : (
                    <g key={payload?.key} />
                  )
                }
                activeDot={{
                  r: 5,
                  fill: color,
                  stroke: 'var(--card)',
                  strokeWidth: 2,
                }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}
