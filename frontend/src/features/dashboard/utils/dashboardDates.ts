export type DashboardPeriod =
  'TODAY' | 'THIS_WEEK' | 'THIS_MONTH' | 'THIS_YEAR' | 'ALL_TIME' | 'CUSTOM';

export interface DashboardDateRange {
  startDate: string;
  endDate: string;
}

export const DASHBOARD_PERIODS: {
  value: DashboardPeriod;
  label: string;
}[] = [
  { value: 'TODAY', label: 'Today' },
  { value: 'THIS_WEEK', label: 'This Week' },
  { value: 'THIS_MONTH', label: 'This Month' },
  { value: 'THIS_YEAR', label: 'This Year' },
  { value: 'ALL_TIME', label: 'All Time' },
  { value: 'CUSTOM', label: 'Custom' },
];

export function getVietnamToday(): Date {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(new Date());

  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);

  return new Date(get('year'), get('month') - 1, get('day'));
}

export function formatDashboardDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export function isValidDashboardDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function isValidDashboardRange(range: DashboardDateRange): boolean {
  return (
    isValidDashboardDate(range.startDate) &&
    isValidDashboardDate(range.endDate) &&
    range.startDate <= range.endDate
  );
}

export function getDashboardDateRange(
  period: Exclude<DashboardPeriod, 'CUSTOM'>,
  today = getVietnamToday(),
): DashboardDateRange {
  const year = today.getFullYear();
  const month = today.getMonth();

  let start = new Date(today);
  let end = new Date(today);

  switch (period) {
    case 'TODAY':
      break;

    case 'THIS_WEEK': {
      const offset = (today.getDay() + 6) % 7;

      start.setDate(today.getDate() - offset);
      end = new Date(start);
      end.setDate(start.getDate() + 6);
      break;
    }

    case 'THIS_MONTH':
      start = new Date(year, month, 1);
      end = new Date(year, month + 1, 0);
      break;

    case 'THIS_YEAR':
      start = new Date(year, 0, 1);
      end = new Date(year, 11, 31);
      break;

    case 'ALL_TIME':
      start = new Date(2000, 0, 1);
      end = new Date(year, 11, 31);
      break;
  }

  return {
    startDate: formatDashboardDate(start),
    endDate: formatDashboardDate(end),
  };
}
