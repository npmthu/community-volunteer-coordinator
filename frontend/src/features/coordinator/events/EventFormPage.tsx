import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/shared/components/Button';
import {
  DEMO_CATEGORIES,
  getEvents,
  nextEventId,
  saveEvents,
  type DemoEvent,
  type EventStatus,
} from '../data/eventsStore';

const emptyForm = {
  title: '',
  description: '',
  location: '',
  address: '',
  categoryId: '1',
  startDate: '',
  endDate: '',
  status: 'DRAFT' as EventStatus,
};

export function EventFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const existing = id ? getEvents().find((event) => event.id === Number(id)) : undefined;
  const [form, setForm] = useState(
    existing
      ? {
          title: existing.title,
          description: existing.description,
          location: existing.location,
          address: existing.address,
          categoryId: String(existing.categoryId),
          startDate: existing.startDate,
          endDate: existing.endDate,
          status: existing.status,
        }
      : emptyForm,
  );
  const [error, setError] = useState('');
  const fieldClass =
    'mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100';
  const labelClass = 'text-sm font-semibold text-slate-700';

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (!form.title.trim() || form.title.trim().length > 150)
      return setError('Enter an event title (maximum 150 characters).');
    if (!form.location.trim() || !form.address.trim())
      return setError('Location and detailed address are required.');
    if (!form.startDate || !form.endDate) return setError('Start date and end date are required.');
    if (form.endDate < form.startDate) return setError('End date must be on or after start date.');
    const events = getEvents();
    const payload: DemoEvent = {
      id: existing?.id ?? nextEventId(events),
      title: form.title.trim(),
      description: form.description.trim(),
      location: form.location.trim(),
      address: form.address.trim(),
      categoryId: Number(form.categoryId),
      startDate: form.startDate,
      endDate: form.endDate,
      status: form.status,
    };
    saveEvents(
      existing
        ? events.map((item) => (item.id === existing.id ? payload : item))
        : [...events, payload],
    );
    navigate('/coordinator/events');
  }

  if (id && !existing)
    return (
      <section className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="text-2xl font-bold">Event not found</h1>
        <Link className="mt-4 inline-block text-blue-600" to="/coordinator/events">
          Back to events
        </Link>
      </section>
    );

  return (
    <section className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Link
        to="/coordinator/events"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-blue-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to events
      </Link>
      <div className="mt-5">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-600">
          Coordinator workspace
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-950">
          {existing ? 'Edit event' : 'Create event'}
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Fill in the event details. Fields marked * are required.
        </p>
      </div>
      <form
        onSubmit={handleSubmit}
        className="mt-7 space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
      >
        <div>
          <label className={labelClass} htmlFor="event-title">
            Event title *
          </label>
          <input
            id="event-title"
            required
            maxLength={150}
            value={form.title}
            onChange={(e) => update('title', e.target.value)}
            className={fieldClass}
            placeholder="e.g. Community clean-up day"
          />
          <p className="mt-1 text-right text-xs text-slate-400">{form.title.length}/150</p>
        </div>
        <div>
          <label className={labelClass} htmlFor="event-description">
            Description
          </label>
          <textarea
            id="event-description"
            rows={4}
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            placeholder="Describe the purpose and activities..."
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="event-category">
              Category *
            </label>
            <select
              id="event-category"
              required
              value={form.categoryId}
              onChange={(e) => update('categoryId', e.target.value)}
              className={fieldClass}
            >
              {DEMO_CATEGORIES.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="event-location">
              Location / City *
            </label>
            <input
              id="event-location"
              required
              value={form.location}
              onChange={(e) => update('location', e.target.value)}
              className={fieldClass}
              placeholder="e.g. Ho Chi Minh City"
            />
          </div>
        </div>
        <div>
          <label className={labelClass} htmlFor="event-address">
            Detailed address *
          </label>
          <input
            id="event-address"
            required
            value={form.address}
            onChange={(e) => update('address', e.target.value)}
            className={fieldClass}
            placeholder="Street, ward, district..."
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="event-start">
              Start date *
            </label>
            <input
              id="event-start"
              required
              type="date"
              value={form.startDate}
              onChange={(e) => update('startDate', e.target.value)}
              className={fieldClass}
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="event-end">
              End date *
            </label>
            <input
              id="event-end"
              required
              type="date"
              min={form.startDate || undefined}
              value={form.endDate}
              onChange={(e) => update('endDate', e.target.value)}
              className={fieldClass}
            />
          </div>
        </div>
        <div>
          <label className={labelClass} htmlFor="event-status">
            Status
          </label>
          <select
            id="event-status"
            value={form.status}
            onChange={(e) => update('status', e.target.value as EventStatus)}
            className={fieldClass}
          >
            <option value="DRAFT">Draft</option>
            <option value="ACTIVE">Active</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-5 sm:flex-row">
          <Button asChild type="button" variant="outline">
            <Link to="/coordinator/events">Cancel</Link>
          </Button>
          <Button type="submit">{existing ? 'Save changes' : 'Create event'}</Button>
        </div>
      </form>
    </section>
  );
}
