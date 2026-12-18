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
import {
  useDeleteShiftMutation,
  useGetCurrentUserQuery,
  useGetEventQuery,
  useGetMyShiftsQuery,
  useGetShiftsQuery,
  useSignUpForShiftMutation,
} from '../generated/graphql';
import { PlanSchedulesDrawer } from '../features/schedule-planning/PlanSchedulesDrawer';

export function EventDetailPage() {
  const { id } = useParams();
  const eventId = Number(id);
  const isValidId = Number.isInteger(eventId) && eventId > 0;

  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const debouncedSearch = useDebouncedValue(search.trim().toLowerCase(), 250);

  // null = đóng; { shift: null } = tạo mới; { shift } = sửa
  const [formDialog, setFormDialog] = useState<{
    shift: Shift | null;
  } | null>(null);

  const [deletingShiftId, setDeletingShiftId] = useState<number | null>(null);
  const [pageError, setPageError] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const [applyingShiftId, setApplyingShiftId] = useState<number | null>(null);
  const [planDrawerOpen, setPlanDrawerOpen] = useState(false);

  const { data: eventData, loading: eventLoading } = useGetEventQuery({
    variables: { id: isValidId ? eventId : 0 },
    skip: !isValidId,
    fetchPolicy: 'cache-and-network',
  });
  const event = eventData?.event;
  const { data: currentUserData } = useGetCurrentUserQuery({ fetchPolicy: 'cache-and-network' });
  const currentUser = currentUserData?.me;
  const canManage = Boolean(
    currentUser?.role === 'COORDINATOR' && event?.coordinatorId === currentUser.id,
  );
  const canApply = currentUser?.role === 'VOLUNTEER';
  const { data: myShiftsData, refetch: refetchMyShifts } = useGetMyShiftsQuery({
    skip: !canApply,
    fetchPolicy: 'cache-and-network',
  });

  const { data, loading, error, refetch } = useGetShiftsQuery({
    variables: { eventId },
    skip: !isValidId,
    fetchPolicy: 'cache-and-network',
  });

  const [deleteShift, { loading: deleting }] = useDeleteShiftMutation();
  const [signUpForShift] = useSignUpForShiftMutation();

  const shifts = useMemo(() => data?.shifts ?? [], [data]);
  const viewerStatusByShift = useMemo(
    () =>
      new Map(
        (myShiftsData?.myShifts ?? [])
          .filter((schedule) => schedule.shift?.eventId === eventId)
          .map((schedule) => [schedule.shiftId, schedule.status]),
      ),
    [eventId, myShiftsData],
  );
  const hasReviewApplications = shifts.some(
    (shift) => shift.pendingCount > 0 || shift.waitlistedCount > 0,
  );

  const filteredShifts = useMemo(() => {
    return shifts.filter(
      (shift) =>
        (!debouncedSearch || shift.shiftName.toLowerCase().includes(debouncedSearch)) &&
        (!dateFilter || shift.shiftDate === dateFilter),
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
    if (deletingShiftId === null) return;

    setPageError('');

    try {
      await deleteShift({
        variables: { id: deletingShiftId },
      });
    } catch (mutationError) {
      setDeletingShiftId(null);
      setPageError(getErrorMessage(mutationError));
      return;
    }

    setDeletingShiftId(null);
    await reload();
  }

  async function handleApply(shiftId: number) {
    setApplyingShiftId(shiftId);
    setPageError('');
    try {
      const result = await signUpForShift({ variables: { shiftId } });
      await Promise.all([refetch(), canApply ? refetchMyShifts() : Promise.resolve()]);
      setToastMessage(
        result.data?.signUpForShift.eligibilityWarnings.length
          ? `${result.data.signUpForShift.eligibilityWarnings.join(' ')} Your application was sent for coordinator review.`
          : event?.applicationMode === 'REVIEW'
            ? 'Application sent. The coordinator reviews applications.'
            : 'You are signed up for this shift.',
      );
    } catch (applyError) {
      setPageError(getErrorMessage(applyError));
    } finally {
      setApplyingShiftId(null);
    }
  }

  if (!isValidId) {
    return (
      <section className="mx-auto max-w-6xl px-6 py-20">
        <p className="text-red-600">Invalid event ID.</p>

        <Link to="/events" className="mt-4 inline-block text-emerald-800 underline">
          Back to Events
        </Link>
      </section>
    );
  }

  if (eventLoading && !event) {
    return (
      <section className="mx-auto max-w-6xl px-6 py-20">
        <p role="status" aria-live="polite" className="text-slate-600">
          Loading event…
        </p>
      </section>
    );
  }

  if (!event) {
    return (
      <section className="mx-auto max-w-6xl px-6 py-20">
        <p role="alert" className="text-red-700">
          Event could not be loaded.
        </p>
        <Link to="/events" className="mt-4 inline-block underline">
          Back to events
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

            <h1 className="mt-3 text-4xl font-bold tracking-wide">{event.title}</h1>

            <p className="mt-3 text-base text-white/85">
              {canManage
                ? 'Manage and track volunteer shifts'
                : 'Explore and apply to volunteer shifts'}
            </p>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          {/* Back button and coordinator actions */}
          <div className="flex flex-wrap items-center justify-between gap-4 py-5">
            <Link
              to="/events"
              className="font-semibold text-slate-800 underline underline-offset-4 hover:text-emerald-800"
            >
              ← Back to Events
            </Link>

            <div className="flex flex-wrap gap-3">
              {canManage && event.applicationMode === 'REVIEW' && (
                <Button
                  variant="outline"
                  disabled={!hasReviewApplications}
                  title={
                    hasReviewApplications
                      ? undefined
                      : 'There are no pending or waitlisted applications to plan.'
                  }
                  onClick={() => setPlanDrawerOpen(true)}
                >
                  Plan schedules
                </Button>
              )}
              {canManage && (
                <Button
                  onClick={() => setFormDialog({ shift: null })}
                  className="rounded-full bg-[#365b35] px-6 text-white hover:bg-[#29472a]"
                >
                  + Create Shift
                </Button>
              )}
            </div>
          </div>

          {canApply && event.applicationMode === 'REVIEW' && (
            <p className="mb-4 rounded-xl bg-white p-3 text-sm text-slate-600">
              The coordinator reviews applications before confirming shifts.
            </p>
          )}

          {toastMessage && (
            <p
              role="status"
              aria-live="polite"
              className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800"
            >
              {toastMessage}
            </p>
          )}

          {/* Search and date filter (dùng chung SearchFilterBar + date input) */}
          <div className="mb-5">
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
            canManage={canManage}
            canApply={canApply}
            applicationMode={event.applicationMode}
            viewerStatusByShift={viewerStatusByShift}
            applyingShiftId={applyingShiftId}
            onApply={(shiftId) => void handleApply(shiftId)}
            onEdit={(shift) => setFormDialog({ shift })}
            onDelete={(shift) => setDeletingShiftId(shift.id)}
          />

          <p className="mt-4 text-sm text-slate-600">
            Showing {filteredShifts.length} of {shifts.length} shifts
          </p>
        </div>
      </section>

      {/* Create / Edit Shift dialog */}
      {formDialog && (
        <ShiftFormDialog
          eventId={eventId}
          shift={formDialog.shift}
          onClose={() => setFormDialog(null)}
          onSaved={handleSaved}
        />
      )}

      <PlanSchedulesDrawer
        open={planDrawerOpen}
        eventId={eventId}
        shifts={shifts}
        onClose={() => setPlanDrawerOpen(false)}
        onApplied={async () => {
          setPlanDrawerOpen(false);
          setToastMessage('Schedule plan applied successfully.');
          await Promise.all([refetch(), canApply ? refetchMyShifts() : Promise.resolve()]);
        }}
      />

      {/* Delete confirmation dialog */}
      <ConfirmDialog
        isOpen={deletingShiftId !== null}
        onClose={() => {
          if (!deleting) {
            setDeletingShiftId(null);
          }
        }}
        onConfirm={() => void handleDelete()}
        title="Delete Shift"
        confirmLabel="Delete"
        pendingLabel="Deleting..."
        isPending={deleting}
      >
        Are you sure you want to delete this shift? This action cannot be undone. Shifts with
        existing sign-ups cannot be deleted.
      </ConfirmDialog>
    </>
  );
}
