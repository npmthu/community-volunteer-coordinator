export type MetricTone = 'events' | 'volunteers' | 'shifts' | 'attendance';

export const metricColors = {
  events: {
    color: 'var(--metric-events)',
    soft: 'var(--metric-events-soft)',
  },
  volunteers: {
    color: 'var(--metric-volunteers)',
    soft: 'var(--metric-volunteers-soft)',
  },
  shifts: {
    color: 'var(--metric-shifts)',
    soft: 'var(--metric-shifts-soft)',
  },
  attendance: {
    color: 'var(--metric-attendance)',
    soft: 'var(--metric-attendance-soft)',
  },
} satisfies Record<
  MetricTone,
  {
    color: string;
    soft: string;
  }
>;

export const categoryColors = [
  'var(--category-1)',
  'var(--category-2)',
  'var(--category-3)',
  'var(--category-4)',
  'var(--category-5)',
  'var(--category-6)',
];
