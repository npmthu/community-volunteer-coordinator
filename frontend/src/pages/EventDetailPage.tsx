import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button } from '@/shared/components/Button';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { Input } from '@/shared/components/Input';
import { SearchFilterBar } from '@/shared/components/SearchFilterBar';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { type Shift, ShiftFormDialog } from '../features/shifts/components/ShiftFormDialog';
import { ShiftTable } from '../features/shifts/components/ShiftTable';
import { getErrorMessage } from '../features/shifts/utils/shiftErrors';
import { useDeleteShiftMutation, useGetEventQuery, useGetShiftsQuery } from '../generated/graphql';
import { normalizeDate } from '../features/shifts/utils/dateTime';

export function EventDetailPage() {
  const { id } = useParams();
  const eventId = Number(id);
  const isValidId = Number.isInteger(eventId) && eventId > 0;

  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const debouncedSearch = useDebouncedValue(search.trim().toLowerCase(), 250);
  const {
    data: eventData,
    loading: eventLoading,
    error: eventError,
    refetch: refetchEvent,
  } = useGetEventQuery({
    variables: { id: eventId },
    skip: !isValidId,
    fetchPolicy: 'cache-and-network',
  });

  const event = eventData?.event;

  const eventStartDate = event?.startDate.slice(0, 10) ?? '';
  const eventEndDate = event?.endDate.slice(0, 10) ?? '';

  // null = đóng; { shift: null } = tạo mới; { shift } = sửa
  const [formDialog, setFormDialog] = useState<{
    shift: Shift | null;
  } | null>(null);

  const [deletingShift, setDeletingShift] = useState<Shift | null>(null);
  const [pageError, setPageError] = useState('');

  const { data, loading, error, refetch } = useGetShiftsQuery({
    variables: { eventId },
    skip: !isValidId,
    fetchPolicy: 'cache-and-network',
  });

  const [deleteShift, { loading: deleting }] = useDeleteShiftMutation();

  const shifts = useMemo(() => data?.shifts ?? [], [data]);

  const filteredShifts = useMemo(() => {
    return shifts.filter(
      (shift) =>
        (!debouncedSearch || shift.shiftName.toLowerCase().includes(debouncedSearch)) &&
        (!dateFilter || normalizeDate(shift.shiftDate) === dateFilter),
    );
  }, [shifts, debouncedSearch, dateFilter]);

  const hasActiveFilter = search.trim().length > 0 || Boolean(dateFilter);

  const handleResetFilters = () => {
    setSearch('');
    setDateFilter('');
  };

  async function reload() {
    try {
      await refetch();
      setPageError('');
    } catch (reloadError) {
      setPageError(getErrorMessage(reloadError));
    }
  }

  async function handleSaved() {
    setFormDialog(null);
    await reload();
  }

  async function handleDelete() {
    if (!deletingShift) return;

    const shiftToDelete = deletingShift;

    setPageError('');

    try {
      await deleteShift({
        variables: { id: shiftToDelete.id },
      });
    } catch (mutationError) {
      setDeletingShift(null);
      setPageError(getErrorMessage(mutationError));
      return;
    }

    setDeletingShift(null);

    try {
      await refetch();
    } catch (reloadError) {
      setPageError(
        `Shift "${shiftToDelete.shiftName}" was deleted successfully, but the list could not be refreshed. ${getErrorMessage(reloadError)}`,
      );
    }
  }

  if (!isValidId) {
    return (
      <section className="mx-auto max-w-6xl px-6 py-20">
        <p className="text-red-600">Invalid event ID.</p>

        <Link to="/coordinator/events" className="mt-4 inline-block text-emerald-800 underline">
          Back to Events
        </Link>
      </section>
    );
  }

  return (
    <>
      <section className="min-h-screen bg-[#e5eae6] pb-12">
        {/* Page banner */}
        <div className="relative flex min-h-52 items-center justify-center overflow-hidden bg-[#263d30] px-6 text-center">
          <div className="absolute inset-0 bg-gradient-to-r from-black/65 to-black/35" />

          <div className="relative z-10 text-white">
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-emerald-100">
              Coordinator workspace
            </p>

            <h1 className="mt-3 text-4xl font-bold tracking-wide">SHIFTS</h1>

            <p className="mt-3 text-base text-white/85">Manage and track volunteer shifts</p>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          {/* Back button and Create Shift */}
          <div className="flex flex-wrap items-center justify-between gap-4 py-5">
            <Link
              to="/coordinator/events"
              className="font-semibold text-slate-800 underline underline-offset-4 hover:text-emerald-800"
            >
              ← Back to Events
            </Link>

            <Button
              disabled={!event || eventLoading || Boolean(eventError)}
              onClick={() => setFormDialog({ shift: null })}
              className="rounded-full bg-[#365b35] px-6 text-white hover:bg-[#29472a]"
            >
              + Create Shift
            </Button>
          </div>

          {/* Search and date filter (dùng chung SearchFilterBar + date input) */}
          <div className="mb-5">
            {/* Parent Event information */}
            <div className="mb-6 rounded-2xl bg-white p-5 shadow-sm">
              {eventLoading && !event ? (
                <p className="text-sm text-slate-500">Loading event information...</p>
              ) : eventError ? (
                <div role="alert" className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-red-600">
                    Failed to load event information: {getErrorMessage(eventError)}
                  </p>

                  <Button variant="outline" size="sm" onClick={() => void refetchEvent()}>
                    Retry
                  </Button>
                </div>
              ) : event ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Event information
                    </p>

                    <span className="rounded-full bg-[#e5eae6] px-3 py-1 text-xs font-semibold text-[#365b35]">
                      {event.status.replace('_', ' ')}
                    </span>
                  </div>

                  <h2 className="mt-3 text-xl font-bold text-[#365b35]">{event.title}</h2>

                  <div className="mt-3 grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
                    <p>
                      <span className="font-semibold text-slate-800">Location: </span>
                      {event.location}
                    </p>

                    <p>
                      <span className="font-semibold text-slate-800">Address: </span>
                      {event.address}
                    </p>

                    <p>
                      <span className="font-semibold text-slate-800">Start date: </span>
                      {eventStartDate}
                    </p>

                    <p>
                      <span className="font-semibold text-slate-800">End date: </span>
                      {eventEndDate}
                    </p>

                    <p>
                      <span className="font-semibold text-slate-800">Category: </span>
                      {event.category?.categoryName ?? 'Uncategorized'}
                    </p>
                  </div>
                </>
              ) : (
                <p className="text-sm text-slate-500">Event information is unavailable.</p>
              )}
            </div>
            <SearchFilterBar
              searchValue={search}
              onSearchChange={setSearch}
              searchPlaceholder="Search a shift..."
              showReset={hasActiveFilter}
              onReset={handleResetFilters}
            >
              <Input
                type="date"
                aria-label="Filter by date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="h-10 w-44 rounded-lg border-slate-200 bg-white text-slate-700"
              />
            </SearchFilterBar>
          </div>

          {/* Query error */}
          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              Failed to load shifts: {getErrorMessage(error)}
              <Button variant="outline" size="sm" className="ml-3" onClick={() => void reload()}>
                Retry
              </Button>
            </div>
          )}

          {/* Page error */}
          {pageError && (
            <div
              role="alert"
              className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              <span>{pageError}</span>

              <button type="button" onClick={() => setPageError('')} className="font-semibold">
                Dismiss
              </button>
            </div>
          )}

          {/* Shifts table */}
          <ShiftTable
            shifts={filteredShifts}
            totalCount={shifts.length}
            loading={loading}
            hasError={Boolean(error)}
            paginationResetKey={`${search.trim().toLowerCase()}|${dateFilter}`}
            onEdit={(shift) => setFormDialog({ shift })}
            onDelete={setDeletingShift}
          />
        </div>
      </section>

      {/* Create / Edit Shift dialog */}
      {formDialog && (
        <ShiftFormDialog
          eventId={eventId}
          eventTitle={event?.title ?? ''}
          eventStartDate={eventStartDate}
          eventEndDate={eventEndDate}
          shift={formDialog.shift}
          onClose={() => setFormDialog(null)}
          onSaved={handleSaved}
        />
      )}

      {/* Delete confirmation dialog */}
      <ConfirmDialog
        isOpen={deletingShift !== null}
        onClose={() => {
          if (!deleting) {
            setDeletingShift(null);
          }
        }}
        onConfirm={() => void handleDelete()}
        title="Delete Shift"
        confirmLabel="Delete"
        pendingLabel="Deleting..."
        isPending={deleting}
      >
        Are you sure you want to delete <strong>{deletingShift?.shiftName ?? 'this shift'}</strong>?
        This action cannot be undone. Shifts with existing sign-ups cannot be deleted.
      </ConfirmDialog>
    </>
  );
}
