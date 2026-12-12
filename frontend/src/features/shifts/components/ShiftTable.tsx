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
  onEdit: (shift: Shift) => void;
  onDelete: (shift: Shift) => void;
};

const columns = ['Shift', 'Date', 'Time', 'Volunteers', 'Experience', 'Actions'];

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
  if (totalCount > 0) {
    return ['No matching shifts', 'Try changing your search or date filter.'];
  }
  if (loading) return ['Loading shifts...', ''];
  if (hasError) return ['Shifts could not be loaded', 'Use Retry above to try again.'];
  return ['No shifts yet', 'Create the first shift for this event.'];
}

export function ShiftTable(props: Props) {
  const { shifts, onEdit, onDelete } = props;
  const [title, hint] = emptyState(props);

  return (
    <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
      <Table>
        <TableHeader>
          <TableRow className="bg-[#d8d9d8] hover:bg-[#d8d9d8]">
            {columns.map((column) => (
              <TableHead key={column} className="px-5 py-4 text-center font-bold text-slate-900">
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
                {hint && <p className="mt-2 text-sm text-slate-500">{hint}</p>}
              </TableCell>
            </TableRow>
          ) : (
            shifts.map((shift) => (
              <TableRow key={shift.id} className="border-b-4 border-[#e5eae6]">
                <TableCell className="px-5 py-5 text-center font-semibold text-slate-800">
                  {shift.shiftName}
                  {shift.description && (
                    <p className="mt-1 max-w-48 truncate text-xs font-normal text-slate-500">
                      {shift.description}
                    </p>
                  )}
                </TableCell>
                <TableCell className="whitespace-nowrap text-center text-slate-700">
                  {formatDate(shift.shiftDate)}
                </TableCell>
                <TableCell className="whitespace-nowrap text-center text-slate-700">
                  {shift.startTime.slice(0, 5)} – {shift.endTime.slice(0, 5)}
                </TableCell>
                <TableCell className="text-center">
                  <span className="font-semibold text-slate-800">
                    {shift.signedUpCount}/{shift.quota}
                  </span>
                  <p className="mt-1 text-xs text-slate-500">{shift.slotsLeft} slots left</p>
                </TableCell>
                <TableCell className="text-center">
                  <Badge variant={shift.expRequired ? 'warning' : 'success'}>
                    {shift.expRequired ? 'Required' : 'Not required'}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex justify-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onEdit(shift)}
                      aria-label={`Edit ${shift.shiftName}`}
                    >
                      Edit
                    </Button>
                    {/* span giữ tooltip khi nút bị disable */}
                    <span
                      title={
                        shift.signedUpCount > 0 ? 'Cannot delete a shift with sign-ups' : undefined
                      }
                    >
                      <Button
                        variant="destructive"
                        size="sm"
                        disabled={shift.signedUpCount > 0}
                        onClick={() => onDelete(shift)}
                        aria-label={`Delete ${shift.shiftName}`}
                      >
                        Delete
                      </Button>
                    </span>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
