import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, MapPin, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Badge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import {
  DEMO_CATEGORIES,
  formatEventDate,
  getCategoryName,
  getEvents,
  saveEvents,
  type DemoEvent,
  type EventStatus,
} from '../data/eventsStore';

const statusVariant: Record<EventStatus, 'success' | 'warning' | 'secondary' | 'destructive'> = {
  ACTIVE: 'success',
  DRAFT: 'warning',
  COMPLETED: 'secondary',
  CANCELLED: 'destructive',
};

export function EventsManagementPage() {
  const [events, setEvents] = useState<DemoEvent[]>(getEvents);
  const [search, setSearch] = useState('');
  const [location, setLocation] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [category, setCategory] = useState('ALL');
  const [deleteTarget, setDeleteTarget] = useState<DemoEvent | null>(null);

  const locations = useMemo(
    () => [...new Set(events.map((event) => event.location))].sort(),
    [events],
  );
  const filtered = useMemo(
    () =>
      events.filter((event) => {
        const query = search.trim().toLowerCase();
        const matchesSearch =
          !query ||
          `${event.title} ${event.location} ${event.address}`.toLowerCase().includes(query);
        return (
          matchesSearch &&
          (location === 'ALL' || event.location === location) &&
          (status === 'ALL' || event.status === status) &&
          (category === 'ALL' || String(event.categoryId) === category)
        );
      }),
    [events, search, location, status, category],
  );

  function deleteEvent() {
    if (!deleteTarget) return;
    const next = events.filter((event) => event.id !== deleteTarget.id);
    saveEvents(next);
    setEvents(next);
    setDeleteTarget(null);
  }

  const selectClass =
    'h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500';

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-600">
            Coordinator workspace
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-950">My Events</h1>
          <p className="mt-2 text-sm text-slate-500">
            Create, update and manage your community events.
          </p>
        </div>
        <Button asChild>
          <Link to="/coordinator/events/new">
            <Plus className="mr-2 h-4 w-4" />
            Create event
          </Link>
        </Button>
      </div>

      <div className="mb-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-[minmax(220px,1fr)_repeat(3,minmax(150px,190px))]">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            aria-label="Search events"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search title, location or address"
            className="h-11 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>
        <select
          aria-label="Filter by location"
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          className={selectClass}
        >
          <option value="ALL">All locations</option>
          {locations.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by category"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className={selectClass}
        >
          <option value="ALL">All categories</option>
          {DEMO_CATEGORIES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className={selectClass}
        >
          <option value="ALL">All statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="ACTIVE">Active</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      <div className="mb-4 text-sm text-slate-500">
        Showing {filtered.length} of {events.length} event{events.length === 1 ? '' : 's'}
      </div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="hidden grid-cols-[minmax(0,2fr)_1fr_1fr_110px_100px] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 md:grid">
          <span>Event</span>
          <span>Category</span>
          <span>Date</span>
          <span>Status</span>
          <span className="text-right">Actions</span>
        </div>
        {filtered.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <CalendarDays className="mx-auto h-9 w-9 text-slate-300" />
            <h2 className="mt-3 font-semibold text-slate-800">No events found</h2>
            <p className="mt-1 text-sm text-slate-500">
              Change your filters or create a new event.
            </p>
          </div>
        ) : (
          filtered.map((event) => (
            <div
              key={event.id}
              className="grid gap-3 border-b border-slate-100 px-5 py-4 last:border-0 md:grid-cols-[minmax(0,2fr)_1fr_1fr_110px_100px] md:items-center md:gap-4"
            >
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900">{event.title}</p>
                <p className="mt-1 flex items-center gap-1 truncate text-xs text-slate-500">
                  <MapPin className="h-3 w-3 shrink-0" />
                  {event.location} · {event.address}
                </p>
              </div>
              <span className="text-sm text-slate-600">{getCategoryName(event.categoryId)}</span>
              <span className="text-sm text-slate-600">
                {formatEventDate(event.startDate)}
                {event.endDate !== event.startDate ? ` – ${formatEventDate(event.endDate)}` : ''}
              </span>
              <span>
                <Badge variant={statusVariant[event.status]}>{event.status}</Badge>
              </span>
              <div className="flex gap-2 md:justify-end">
                <Link
                  aria-label={`Edit ${event.title}`}
                  to={`/coordinator/events/${event.id}/edit`}
                  className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                >
                  <Pencil className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  aria-label={`Delete ${event.title}`}
                  onClick={() => setDeleteTarget(event)}
                  className="rounded-lg border border-slate-200 p-2 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={deleteEvent}
        title="Delete event?"
        confirmLabel="Delete event"
      >
        This will permanently delete “{deleteTarget?.title}” from this browser's demo data.
      </ConfirmDialog>
      <p className="mt-4 text-xs text-slate-400">
        Demo mode: changes are saved in this browser only (localStorage).
      </p>
    </section>
  );
}
