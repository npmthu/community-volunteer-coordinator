import { Children, type ReactNode } from 'react';
import { Button } from '@/shared/components/Button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/Table';

interface VolunteerTableProps {
  children?: ReactNode;
  emptyMessage?: string;
  isLoading?: boolean;
  isPageTransition?: boolean;
  pageSize: number;
  errorMessage?: string;
  onRetry?: () => void;
}

const COLUMNS = [
  { label: 'No', className: 'w-0 whitespace-nowrap text-center' },
  { label: 'Volunteer', className: '' },
  { label: 'Location', className: '' },
  { label: 'Skills', className: '' },
  { label: 'Status', className: 'w-0 whitespace-nowrap text-center' },
  { label: 'Actions', className: 'w-0 whitespace-nowrap text-center' },
];

export function VolunteerTable({
  children,
  emptyMessage = 'No volunteers to display.',
  isLoading = false,
  isPageTransition = false,
  pageSize,
  errorMessage,
  onRetry,
}: VolunteerTableProps) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-300 bg-white">
      <Table className="table-auto">
        <TableHeader>
          <TableRow className="border-b border-slate-300 hover:bg-transparent">
            {COLUMNS.map((column) => (
              <TableHead
                key={column.label}
                scope="col"
                className={`py-3.5 text-sm font-semibold text-slate-800 ${column.className}`}
              >
                {column.label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>

        <TableBody aria-busy={isLoading} inert={isPageTransition}>
          {isLoading && !isPageTransition ? (
            Array.from({ length: pageSize }, (_, index) => (
              <TableRow key={index} className="hover:bg-transparent">
                {COLUMNS.map((column) => (
                  <TableCell key={column.label} className="py-3.5">
                    <div className="h-4 animate-pulse rounded bg-slate-200" aria-hidden="true" />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : errorMessage ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={COLUMNS.length} className="py-8 text-center">
                <p role="alert" className="text-sm text-red-600">
                  {errorMessage}
                </p>
                {onRetry && (
                  <Button type="button" variant="outline" onClick={onRetry} className="mt-3">
                    Retry
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ) : Children.count(children) > 0 ? (
            children
          ) : (
            <TableRow className="hover:bg-transparent">
              <TableCell
                colSpan={COLUMNS.length}
                className="py-8 text-center text-sm text-slate-500"
              >
                {emptyMessage}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
