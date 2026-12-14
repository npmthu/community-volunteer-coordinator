import type { LucideIcon } from 'lucide-react';

import { metricColors, type MetricTone } from '../utils/dashboardColors';

interface MetricCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone?: MetricTone;
  selected?: boolean;
  onClick?: () => void;
}

export function MetricCard({
  label,
  value,
  icon: Icon,
  tone = 'events',
  selected = false,
  onClick,
}: MetricCardProps) {
  const palette = metricColors[tone];

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className="group min-w-0 w-full cursor-pointer rounded-sm border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-ring"
      style={{
        backgroundColor: selected ? 'var(--primary)' : 'var(--card)',
        borderColor: selected ? 'var(--primary)' : 'var(--border)',
        color: selected ? 'var(--metric-foreground)' : 'var(--foreground)',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`text-xs font-semibold ${selected ? 'opacity-90' : 'text-muted-foreground'}`}
        >
          {label}
        </span>

        <span
          className="flex size-8 shrink-0 items-center justify-center rounded-sm"
          style={{
            backgroundColor: selected ? 'transparent' : palette.soft,
            color: selected ? 'var(--primary-foreground)' : palette.color,
          }}
        >
          <Icon size={17} strokeWidth={1.8} />
        </span>
      </div>

      <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums">{value}</p>
    </button>
  );
}
