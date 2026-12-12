import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '@/shared/components/Button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/Select';
import {
  DEMO_CATEGORIES,
  getEvents,
  nextEventId,
  saveEvents,
  type DemoEvent,
} from '../data/eventsStore';

const EVENT_STATUS_OPTIONS = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
] as const;

const eventFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Event title is required.')
      .max(150, 'Maximum 150 characters allowed.'),
    description: z.string().trim(),
    categoryId: z.string().min(1, 'Please select a category.'),
    location: z.string().trim().min(1, 'Location / City is required.'),
    address: z.string().trim().min(1, 'Detailed address is required.'),
    startDate: z.string().min(1, 'Start date is required.'),
    endDate: z.string().min(1, 'End date is required.'),
    status: z.enum(['DRAFT', 'ACTIVE', 'COMPLETED', 'CANCELLED']),
  })
  .refine((data) => !data.startDate || !data.endDate || data.endDate >= data.startDate, {
    message: 'End date must be on or after start date.',
    path: ['endDate'],
  });

type EventFormValues = z.infer<typeof eventFormSchema>;

export function EventFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const existing = id ? getEvents().find((event) => event.id === Number(id)) : undefined;

  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: existing
      ? {
          title: existing.title,
          description: existing.description,
          categoryId: String(existing.categoryId),
          location: existing.location,
          address: existing.address,
          startDate: existing.startDate,
          endDate: existing.endDate,
          status: existing.status,
        }
      : {
          title: '',
          description: '',
          categoryId: '1',
          location: '',
          address: '',
          startDate: '',
          endDate: '',
          status: 'DRAFT',
        },
  });

  const titleValue = watch('title') ?? '';
  const startDateValue = watch('startDate') ?? '';

  const fieldClass =
    'mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100';
  const labelClass = 'text-sm font-semibold text-slate-700';

  function onSubmit(values: EventFormValues) {
    const events = getEvents();
    const payload: DemoEvent = {
      id: existing?.id ?? nextEventId(events),
      title: values.title.trim(),
      description: (values.description ?? '').trim(),
      location: values.location.trim(),
      address: values.address.trim(),
      categoryId: Number(values.categoryId),
      startDate: values.startDate,
      endDate: values.endDate,
      status: values.status,
    };

    saveEvents(
      existing
        ? events.map((item) => (item.id === existing.id ? payload : item))
        : [...events, payload],
    );
    navigate('/coordinator/events');
  }

  if (id && !existing) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="text-2xl font-bold">Event not found</h1>
        <Link className="mt-4 inline-block text-blue-600" to="/coordinator/events">
          Back to events
        </Link>
      </section>
    );
  }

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
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="mt-7 space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
      >
        <div>
          <label className={labelClass} htmlFor="event-title">
            Event title *
          </label>
          <input
            id="event-title"
            maxLength={150}
            {...register('title')}
            className={fieldClass}
            placeholder="e.g. Community clean-up day"
          />
          <div className="mt-1 flex items-center justify-between gap-2">
            {errors.title ? (
              <p className="text-xs font-medium text-red-600">{errors.title.message}</p>
            ) : (
              <span />
            )}
            <p className="text-xs text-slate-400">{titleValue.length}/150</p>
          </div>
        </div>

        <div>
          <label className={labelClass} htmlFor="event-description">
            Description
          </label>
          <textarea
            id="event-description"
            rows={4}
            {...register('description')}
            className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            placeholder="Describe the purpose and activities..."
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="event-category">
              Category *
            </label>
            <Controller
              name="categoryId"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger
                    id="event-category"
                    className="mt-1.5 h-11 w-full rounded-xl border-slate-200 bg-white px-3 text-sm"
                  >
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {DEMO_CATEGORIES.map((category) => (
                      <SelectItem key={category.id} value={String(category.id)}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.categoryId && (
              <p className="mt-1 text-xs font-medium text-red-600">{errors.categoryId.message}</p>
            )}
          </div>

          <div>
            <label className={labelClass} htmlFor="event-location">
              Location / City *
            </label>
            <input
              id="event-location"
              {...register('location')}
              className={fieldClass}
              placeholder="e.g. Ho Chi Minh City"
            />
            {errors.location && (
              <p className="mt-1 text-xs font-medium text-red-600">{errors.location.message}</p>
            )}
          </div>
        </div>

        <div>
          <label className={labelClass} htmlFor="event-address">
            Detailed address *
          </label>
          <input
            id="event-address"
            {...register('address')}
            className={fieldClass}
            placeholder="Street, ward, district..."
          />
          {errors.address && (
            <p className="mt-1 text-xs font-medium text-red-600">{errors.address.message}</p>
          )}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="event-start">
              Start date *
            </label>
            <input id="event-start" type="date" {...register('startDate')} className={fieldClass} />
            {errors.startDate && (
              <p className="mt-1 text-xs font-medium text-red-600">{errors.startDate.message}</p>
            )}
          </div>

          <div>
            <label className={labelClass} htmlFor="event-end">
              End date *
            </label>
            <input
              id="event-end"
              type="date"
              min={startDateValue || undefined}
              {...register('endDate')}
              className={fieldClass}
            />
            {errors.endDate && (
              <p className="mt-1 text-xs font-medium text-red-600">{errors.endDate.message}</p>
            )}
          </div>
        </div>

        <div>
          <label className={labelClass} htmlFor="event-status">
            Status
          </label>
          <Controller
            name="status"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger
                  id="event-status"
                  className="mt-1.5 h-11 w-full rounded-xl border-slate-200 bg-white px-3 text-sm"
                >
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {EVENT_STATUS_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>

        <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-5 sm:flex-row">
          <Button asChild type="button" variant="outline">
            <Link to="/coordinator/events">Cancel</Link>
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {existing ? 'Save changes' : 'Create event'}
          </Button>
        </div>
      </form>
    </section>
  );
}
