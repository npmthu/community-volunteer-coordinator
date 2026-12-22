import type { ShiftOptionItem } from './attendance.types';

export const ALL = 'ALL';

const FILTER_KEYS = ['q', 'eventId', 'date', 'shift'] as const;

export type FilterKey = (typeof FILTER_KEYS)[number];

type Filters = {
  filterEvent: string;
  filterDate: string;
  filterShift: string;
};

type EventOptionSource = {
  id: number;
  title: string;
};

const matchesEvent = (shift: ShiftOptionItem, event: string) =>
  event === ALL || String(shift.eventId) === event;

const matchesDate = (shift: ShiftOptionItem, date: string) => !date || shift.shiftDate === date;

function setFilter(params: URLSearchParams, key: FilterKey, value: string) {
  if (!value || (key !== 'q' && value === ALL)) {
    params.delete(key);
  } else {
    params.set(key, value);
  }
}

export function resetAttendanceParams(current: URLSearchParams) {
  const next = new URLSearchParams(current);

  FILTER_KEYS.forEach((key) => next.delete(key));
  next.delete('event');

  return next;
}

export function updateAttendanceParams(
  current: URLSearchParams,
  key: FilterKey,
  value: string,
  shifts: ShiftOptionItem[],
) {
  const next = new URLSearchParams(current);

  setFilter(next, key, value);
  next.delete('event');

  if (key === 'q') return next;

  if (key === 'shift' && value && value !== ALL) {
    const shift = shifts.find((item) => String(item.shiftId) === value);

    if (!shift) return new URLSearchParams(current);

    setFilter(next, 'eventId', String(shift.eventId));
    setFilter(next, 'date', shift.shiftDate);

    return next;
  }

  if (key === 'eventId' && value && value !== ALL) {
    const dates = [
      ...new Set(shifts.filter((item) => matchesEvent(item, value)).map((item) => item.shiftDate)),
    ];

    const date = next.get('date');

    if (dates.length === 1) {
      setFilter(next, 'date', dates[0]);
    } else if (date && !dates.includes(date)) {
      next.delete('date');
    }
  }

  if (key === 'date' && value) {
    const event = next.get('eventId') ?? ALL;

    const hasMatchingShift = shifts.some(
      (item) => matchesEvent(item, event) && matchesDate(item, value),
    );

    if (!hasMatchingShift) {
      next.delete('eventId');
    }
  }

  const selected = shifts.find((item) => String(item.shiftId) === next.get('shift'));

  if (
    !selected ||
    !matchesEvent(selected, next.get('eventId') ?? ALL) ||
    !matchesDate(selected, next.get('date') ?? '')
  ) {
    next.delete('shift');
  }

  if (key === 'eventId' && (!value || value === ALL)) {
    next.delete('shift');
  }

  if (key === 'date' && !value) {
    next.delete('shift');
  }

  return next;
}

export function getFilterOptions(
  events: EventOptionSource[],
  shifts: ShiftOptionItem[],
  filters: Filters,
) {
  const { filterEvent, filterDate, filterShift } = filters;

  const eventOptions = events
    .filter(
      (event) =>
        !filterDate ||
        shifts.some((shift) => shift.eventId === event.id && matchesDate(shift, filterDate)),
    )
    .map((event) => ({
      label: event.title,
      value: String(event.id),
    }));

  const available = shifts.filter(
    (shift) => matchesEvent(shift, filterEvent) && matchesDate(shift, filterDate),
  );

  const shiftOptions = [...available]
    .sort(
      (a, b) => a.shiftDate.localeCompare(b.shiftDate) || a.startTime.localeCompare(b.startTime),
    )
    .map((shift) => ({
      label: shift.shiftName,
      value: String(shift.shiftId),
      description: [
        shift.shiftDate.split('-').reverse().join('/'),
        `${shift.startTime} – ${shift.endTime}`,
      ].join(' · '),
    }));

  return {
    eventOptions,
    shiftOptions,
    selectedShift: available.find((shift) => String(shift.shiftId) === filterShift) ?? null,
  };
}

function getNameSearchRank(name: string, keyword: string): number {
  const normalizedName = name.toLowerCase();
  const words = normalizedName.split(/\s+/);

  if (normalizedName === keyword) return 0;
  if (words[0] === keyword) return 1;
  if (normalizedName.startsWith(keyword)) return 2;
  if (words.includes(keyword)) return 3;
  if (words.some((word) => word.startsWith(keyword))) return 4;

  return 5;
}

export function rankAttendanceSearch<T extends { volunteerName: string }>(
  records: T[],
  searchText: string,
): T[] {
  const keyword = searchText.trim().toLowerCase();

  if (!keyword) return records;

  return [...records].sort(
    (a, b) =>
      getNameSearchRank(a.volunteerName, keyword) - getNameSearchRank(b.volunteerName, keyword),
  );
}
