import { useEffect, useState } from 'react';
import { Button } from '@/shared/components/Button';
import { Badge } from '@/shared/components/Badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/Table';
import type { Shift } from './ShiftFormDialog';

type Props = {
  shifts: Shift[];
  totalCount: number;
  loading: boolean;
  hasError: boolean;
  paginationResetKey: string;
  onEdit: (shift: Shift) => void;
  onDelete: (shift: Shift) => void;
};

const PAGE_SIZE = 8;

const columns = ['Shift details', 'Date', 'Time', 'Volunteer capacity', 'Experience', 'Actions'];

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function emptyState({ totalCount, loading, hasError }: Props) {
  if (loading && totalCount === 0) {
    return {
      title: 'Loading shifts...',
      hint: 'Please wait while shift information is being loaded.',
    };
  }

  if (hasError && totalCount === 0) {
    return {
      title: 'Shifts could not be loaded',
      hint: 'Please try again using the Retry button above.',
    };
  }

  if (totalCount > 0) {
    return {
      title: 'No matching shifts',
      hint: 'Try changing your search keywords or date filter.',
    };
  }

  return {
    title: 'No shifts yet',
    hint: 'Create the first shift for this event to get started.',
  };
}

export function ShiftTable(props: Props) {
  const { shifts, onEdit, onDelete, paginationResetKey } = props;

  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(shifts.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    setCurrentPage(1);
  }, [paginationResetKey]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedShifts = shifts.slice(startIndex, startIndex + PAGE_SIZE);

  const { title, hint } = emptyState(props);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-[#e5eae6] hover:bg-[#e5eae6]">
              {columns.map((column) => (
                <TableHead
                  key={column}
                  className="whitespace-nowrap px-5 py-4 text-center text-xs font-bold uppercase tracking-wide text-slate-700"
                >
                  {column}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>

          <TableBody>
            {shifts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="py-14 text-center">
                  <p className="font-semibold text-slate-700">{title}</p>
                  <p className="mt-2 text-sm text-slate-500">{hint}</p>
                </TableCell>
              </TableRow>
            ) : (
              paginatedShifts.map((shift) => {
                const isFull = shift.slotsLeft <= 0;
                const hasSignUps = shift.signedUpCount > 0;

                return (
                  <TableRow
                    key={shift.id}
                    className="border-b border-slate-100 transition-colors hover:bg-slate-50"
                  >
                    <TableCell className="min-w-48 px-5 py-4 text-left">
                      <p className="font-semibold text-slate-800">{shift.shiftName}</p>

                      {shift.description ? (
                        <p
                          className="mt-1 max-w-56 truncate text-xs text-slate-500"
                          title={shift.description}
                        >
                          {shift.description}
                        </p>
                      ) : (
                        <p className="mt-1 text-xs italic text-slate-400">No description</p>
                      )}
                    </TableCell>

                    <TableCell className="whitespace-nowrap text-center text-sm text-slate-700">
                      {formatDate(shift.shiftDate)}
                    </TableCell>

                    <TableCell className="whitespace-nowrap text-center text-sm text-slate-700">
                      {shift.startTime.slice(0, 5)}
                      <span className="mx-1 text-slate-400">–</span>
                      {shift.endTime.slice(0, 5)}
                    </TableCell>

                    <TableCell className="min-w-36 text-center">
                      <p className="font-semibold text-slate-800">
                        {shift.signedUpCount}
                        <span className="font-normal text-slate-400"> / {shift.quota}</span>
                      </p>

                      <Badge variant={isFull ? 'warning' : 'success'}>
                        {isFull ? 'Full' : `${shift.slotsLeft} slots left`}
                      </Badge>
                    </TableCell>

                    <TableCell className="text-center">
                      <Badge variant={shift.expRequired ? 'warning' : 'success'}>
                        {shift.expRequired ? 'Required' : 'Not required'}
                      </Badge>
                    </TableCell>

                    <TableCell className="min-w-36">
                      <div className="flex justify-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onEdit(shift)}
                          aria-label={`Edit ${shift.shiftName}`}
                        >
                          Edit
                        </Button>

                        <span
                          title={
                            hasSignUps
                              ? 'Cannot delete: volunteers have already signed up.'
                              : undefined
                          }
                        >
                          <Button
                            variant="destructive"
                            size="sm"
                            disabled={hasSignUps}
                            onClick={() => onDelete(shift)}
                            aria-label={`Delete ${shift.shiftName}`}
                          >
                            Delete
                          </Button>
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {shifts.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-4">
          <p className="text-sm text-slate-600">
            Showing{' '}
            <span className="font-semibold text-slate-800">
              {startIndex + 1}–{Math.min(startIndex + PAGE_SIZE, shifts.length)}
            </span>{' '}
            of <span className="font-semibold text-slate-800">{shifts.length}</span> shifts
          </p>

          {totalPages > 1 && (
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                disabled={safePage === 1}
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
              >
                Previous
              </Button>

              <span className="whitespace-nowrap text-sm font-medium text-slate-700">
                {safePage} / {totalPages}
              </span>

              <Button
                variant="outline"
                size="sm"
                disabled={safePage === totalPages}
                onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
