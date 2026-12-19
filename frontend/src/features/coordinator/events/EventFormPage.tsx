import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { useEffect, useState } from 'react';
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
  useGetEventQuery,
  useGetEventCategoriesQuery,
  useGetCurrentUserQuery,
  useCreateEventMutation,
  useUpdateEventMutation,
  useCreateShiftMutation,
} from '@/generated/graphql';

import {
  PendingShiftCalendar,
  type PendingShift,
} from '@/features/shifts/components/PendingShiftCalendar';

const EVENT_STATUS_OPTIONS = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'UPCOMING', label: 'Upcoming' },
  { value: 'IN_PROGRESS', label: 'In progress' },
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
    status: z.enum(['DRAFT', 'UPCOMING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']),
  })
  .refine((data) => !data.startDate || !data.endDate || data.endDate >= data.startDate, {
    message: 'End date must be on or after start date.',
    path: ['endDate'],
  });

type EventFormValues = z.infer<typeof eventFormSchema>;

export function EventFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const eventId = id ? Number(id) : undefined;
  const isValidEventId = eventId !== undefined && Number.isInteger(eventId) && eventId > 0;

  const {
    data: eventData,
    loading: eventLoading,
    error: eventError,
    refetch: refetchEvent,
  } = useGetEventQuery({
    variables: { id: eventId ?? 0 },
    skip: !isValidEventId,
    fetchPolicy: 'cache-and-network',
  });

  const {
    data: categoriesData,
    loading: categoriesLoading,
    error: categoriesError,
  } = useGetEventCategoriesQuery({
    fetchPolicy: 'cache-and-network',
  });

  const {
    data: currentUserData,
    loading: currentUserLoading,
    error: currentUserError,
  } = useGetCurrentUserQuery({
    skip: Boolean(id),
    fetchPolicy: 'cache-and-network',
  });

  const existing = eventData?.event;

  const [createEventMutation, { loading: isCreating }] = useCreateEventMutation();
  const [updateEventMutation, { loading: isUpdating }] = useUpdateEventMutation();
  const [createShiftMutation] = useCreateShiftMutation();

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pendingShifts, setPendingShifts] = useState<PendingShift[]>([]);

  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      title: '',
      description: '',
      categoryId: '',
      location: '',
      address: '',
      startDate: '',
      endDate: '',
      status: 'DRAFT',
    },
  });

  useEffect(() => {
    if (!existing) return;

    reset({
      title: existing.title,
      description: existing.description ?? '',
      categoryId: String(existing.categoryId),
      location: existing.location,
      address: existing.address,
      startDate: existing.startDate.slice(0, 10),
      endDate: existing.endDate.slice(0, 10),
      status: existing.status,
    });
  }, [existing, reset]);

  const titleValue = watch('title') ?? '';
  const startDateValue = watch('startDate') ?? '';
  const endDateValue = watch('endDate') ?? '';

  const invalidPendingShifts = pendingShifts.filter(
    (shift) =>
      !startDateValue ||
      !endDateValue ||
      shift.shiftDate < startDateValue ||
      shift.shiftDate > endDateValue,
  );

  const fieldClass =
    'mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100';
  const labelClass = 'text-sm font-semibold text-slate-700';

  async function onSubmit(values: EventFormValues) {
    setSubmitError(null);

    if (!existing && invalidPendingShifts.length > 0) {
      setSubmitError(
        `These shifts are outside the event date range: ${invalidPendingShifts
          .map((shift) => shift.shiftName)
          .join(', ')}. Please update or remove them.`,
      );
      return;
    }

    if (existing && !eventId) {
      setSubmitError('Unable to update this event because its ID is invalid.');
      return;
    }

    if (!existing && currentUserData?.me?.role !== 'COORDINATOR') {
      setSubmitError(
        'Unable to create an event because your coordinator account could not be found.',
      );
      return;
    }

    const input = {
      title: values.title.trim(),
      description: values.description.trim(),
      categoryId: Number(values.categoryId),
      location: values.location.trim(),
      address: values.address.trim(),
      startDate: values.startDate,
      endDate: values.endDate,
      status: values.status,
    };

    try {
      if (existing && eventId) {
        await updateEventMutation({
          variables: { id: eventId, input },
        });

        navigate('/coordinator/events');
        return;
      }

      const coordinatorId = currentUserData?.me?.id;

      if (!coordinatorId) {
        setSubmitError(
          'Unable to create an event because your coordinator account could not be found.',
        );
        return;
      }

      // Step 1: Create Event first
      const eventResult = await createEventMutation({
        variables: {
          input: {
            ...input,
            coordinatorId,
          },
        },
      });

      const createdEventId = eventResult.data?.createEvent.id;

      if (!createdEventId) {
        throw new Error('Event was created but its ID could not be retrieved.');
      }

      // Step 2: Create all pending Shifts under the new Event
      const failedShifts: string[] = [];

      for (const shift of pendingShifts) {
        try {
          await createShiftMutation({
            variables: {
              input: {
                ...shift,
                eventId: createdEventId,
              },
            },
          });
        } catch (error) {
          console.error(`Failed to create shift "${shift.shiftName}":`, error);
          failedShifts.push(shift.shiftName);
        }
      }

      if (failedShifts.length > 0) {
        navigate(`/coordinator/events/${createdEventId}/shifts`, {
          state: {
            warning: `Event was created, but these shifts failed to save: ${failedShifts.join(', ')}. Please add them manually: ${failedShifts.join(', ')}.`,
          },
        });
        return;
      }
      navigate('/coordinator/events');
    } catch (error) {
      console.error(existing ? 'Failed to update event:' : 'Failed to create event:', error);

      setSubmitError(
        error instanceof Error
          ? error.message
          : `Failed to ${existing ? 'update' : 'create'} event. Please try again.`,
      );
    }
  }

  if (id && eventLoading && !eventData) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16">
        <p className="text-sm text-slate-500">Loading event...</p>
      </section>
    );
  }

  if (id && eventError && !eventData) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="text-2xl font-bold">Unable to load event</h1>
        <p className="mt-2 text-sm text-red-600" role="alert">
          {eventError.message}
        </p>
        <button
          type="button"
          onClick={() => void refetchEvent()}
          className="mt-4 text-sm font-semibold text-blue-600"
        >
          Try again
        </button>
        <Link className="mt-4 ml-4 inline-block text-blue-600" to="/coordinator/events">
          Back to events
        </Link>
      </section>
    );
  }

  if (id && !isValidEventId) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="text-2xl font-bold">Invalid event ID</h1>
        <Link className="mt-4 inline-block text-blue-600" to="/coordinator/events">
          Back to events
        </Link>
      </section>
    );
  }

  if (id && !eventLoading && !existing) {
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
                    {categoriesLoading && !categoriesData ? (
                      <SelectItem value="loading" disabled>
                        Loading categories...
                      </SelectItem>
                    ) : categoriesError && !categoriesData ? (
                      <SelectItem value="error" disabled>
                        Unable to load categories
                      </SelectItem>
                    ) : (
                      (categoriesData?.eventCategories ?? []).map((category) => (
                        <SelectItem key={category.id} value={String(category.id)}>
                          {category.categoryName}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              )}
            />
            {categoriesError && (
              <p className="mt-1 text-xs font-medium text-red-600" role="alert">
                Failed to load event categories. Please try again.
              </p>
            )}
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

        {!existing && (
          <>
            <PendingShiftCalendar
              shifts={pendingShifts}
              eventStartDate={startDateValue}
              eventEndDate={endDateValue}
              onChange={setPendingShifts}
              disabled={isSubmitting}
            />

            {invalidPendingShifts.length > 0 && (
              <p className="text-sm font-medium text-red-600" role="alert">
                Some shifts are outside the event date range. Please update or remove:{' '}
                {invalidPendingShifts.map((shift) => shift.shiftName).join(', ')}.
              </p>
            )}
          </>
        )}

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

        {submitError && (
          <p className="text-sm text-red-600" role="alert">
            {submitError}
          </p>
        )}
        {!id && currentUserError && (
          <p className="text-sm text-red-600" role="alert">
            Unable to load your coordinator account: {currentUserError.message}
          </p>
        )}

        <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-5 sm:flex-row">
          <Button asChild type="button" variant="outline">
            <Link to="/coordinator/events">Cancel</Link>
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting || isUpdating || isCreating || (!id && currentUserLoading)}
          >
            {isSubmitting || isUpdating || isCreating
              ? existing
                ? 'Saving...'
                : 'Creating...'
              : existing
                ? 'Save changes'
                : 'Create event'}
          </Button>
        </div>
      </form>
    </section>
  );
}
