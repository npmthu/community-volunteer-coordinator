import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useGetShiftsQuery, useDeleteShiftMutation } from '../generated/graphql';

import { Button } from '@/shared/components/Button';
import { Input } from '@/shared/components/Input';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';

import { ShiftFormDialog, type Shift } from '../features/shifts/components/ShiftFormDialog';
import { ShiftTable } from '../features/shifts/components/ShiftTable';
import { getErrorMessage } from '../features/shifts/utils/shiftErrors';

export function EventDetailPage() {
  const { id } = useParams();
  const eventId = Number(id);
  const isValidId = Number.isInteger(eventId) && eventId > 0;

  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  // null = đóng; { shift: null } = tạo mới; { shift } = sửa
  const [formDialog, setFormDialog] = useState<{
    shift: Shift | null;
  } | null>(null);

  const [deletingShiftId, setDeletingShiftId] = useState<number | null>(null);
  const [pageError, setPageError] = useState('');

  const { data, loading, error, refetch } = useGetShiftsQuery({
    variables: { eventId },
    skip: !isValidId,
    fetchPolicy: 'cache-and-network',
  });

  const [deleteShift, { loading: deleting }] = useDeleteShiftMutation();

  const shifts = useMemo(() => data?.shifts ?? [], [data]);

  const filteredShifts = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return shifts.filter(
      (shift) =>
        shift.shiftName.toLowerCase().includes(keyword) &&
        (!dateFilter || shift.shiftDate === dateFilter),
    );
  }, [shifts, search, dateFilter]);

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
              to="/events"
              className="font-semibold text-slate-800 underline underline-offset-4 hover:text-emerald-800"
            >
              ← Back to Events
            </Link>

            <Button
              onClick={() => setFormDialog({ shift: null })}
              className="rounded-full bg-[#365b35] px-6 text-white hover:bg-[#29472a]"
            >
              + Create Shift
            </Button>
          </div>

          {/* Search and date filter */}
          <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_220px]">
            <Input
              type="search"
              aria-label="Search shifts"
              placeholder="Search a shift..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-11 rounded-full border-0 bg-white px-5"
            />

            <Input
              type="date"
              aria-label="Filter by date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="h-11 border-0 bg-white"
            />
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
