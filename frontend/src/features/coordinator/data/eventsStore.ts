export type EventStatus = 'DRAFT' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';

export interface DemoEvent {
  id: number;
  title: string;
  description: string;
  location: string;
  address: string;
  categoryId: number;
  startDate: string;
  endDate: string;
  status: EventStatus;
}

export const DEMO_CATEGORIES = [
  { id: 1, name: 'Environment' },
  { id: 2, name: 'Education' },
  { id: 3, name: 'Community Support' },
  { id: 4, name: 'Healthcare' },
];

const STORAGE_KEY = 'nabgives_demo_events_v1';
const initialEvents: DemoEvent[] = [
  {
    id: 1,
    title: 'Green Saturday: Clean the Riverside',
    description: 'Join local volunteers to clean the riverside and sort recyclable waste.',
    location: 'Ho Chi Minh City',
    address: 'Saigon Riverside Park, District 1',
    categoryId: 1,
    startDate: '2026-12-19',
    endDate: '2026-12-19',
    status: 'ACTIVE',
  },
  {
    id: 2,
    title: 'Weekend Reading Club',
    description: 'A friendly reading and mentoring session for children.',
    location: 'Thu Duc City',
    address: 'Community Library, Thu Duc City',
    categoryId: 2,
    startDate: '2026-12-20',
    endDate: '2026-12-20',
    status: 'DRAFT',
  },
  {
    id: 3,
    title: 'Community Food Drive',
    description: 'Prepare and distribute food packages to families in need.',
    location: 'Binh Thanh',
    address: 'Ward 25 Community House, Binh Thanh',
    categoryId: 3,
    startDate: '2026-12-22',
    endDate: '2026-12-22',
    status: 'ACTIVE',
  },
];

export function getEvents(): DemoEvent[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === null) return initialEvents;
    const parsed: unknown = JSON.parse(saved);
    return Array.isArray(parsed) ? (parsed as DemoEvent[]) : initialEvents;
  } catch {
    return initialEvents;
  }
}

export function saveEvents(events: DemoEvent[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
}

export function nextEventId(events: DemoEvent[]): number {
  return events.reduce((max, event) => Math.max(max, event.id), 0) + 1;
}

export function getCategoryName(categoryId: number): string {
  return DEMO_CATEGORIES.find((category) => category.id === categoryId)?.name ?? 'Other';
}

export function formatEventDate(value: string): string {
  if (!value) return '—';
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
