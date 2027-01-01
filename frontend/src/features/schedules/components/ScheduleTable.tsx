import type { ScheduleState } from '@/generated/graphql';
import { AlertTriangle, Calendar, Clock, Pencil, Trash2 } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/Table';
import type { EditableSchedule } from './ScheduleFormDialog';

const labels: Record<ScheduleState, string> = {
  ASSIGNED: 'Assigned',
  WAITLISTED: 'Waitlisted',
  INACTIVE: 'Inactive',
};
const styles: Record<ScheduleState, string> = {
  ASSIGNED: 'bg-emerald-100 text-emerald-800',
  WAITLISTED: 'bg-amber-100 text-amber-800',
  INACTIVE: 'bg-slate-100 text-slate-700',
};

export interface ScheduleListItem {
  volunteerId: number;
  volunteerName: string;
  volunteerEmail: string;
  shiftId: number;
  eventId: number;
  eventTitle: string;
  shiftName: string;
  shiftDateLabel: string;
  timeRange: string;
  state: ScheduleState;
  notes?: string | null;
  isConflict: boolean;
  conflictWith?: string[];
}

interface ScheduleTableProps {
  items: ScheduleListItem[];
  loading: boolean;
  hasError: boolean;
  deleting: boolean;
  onEdit: (schedule: EditableSchedule) => void;
  onDelete: (target: {
    volunteerId: number;
    volunteerName: string;
    shiftId: number;
    shiftName: string;
  }) => void;
}

export function ScheduleTable({
  items,
  loading,
  hasError,
  deleting,
  onEdit,
  onDelete,
}: ScheduleTableProps) {
  if (loading && items.length === 0) {
    return (
      <div className="overflow-hidden rounded-xl border border-slate-300 bg-white p-6">
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-10 animate-pulse rounded-lg bg-slate-100" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-300 bg-white">
      <Table className="min-w-[860px] table-fixed">
        <TableHeader>
          <TableRow className="border-b border-slate-300 hover:bg-transparent">
            <TableHead className="w-[23%] py-3.5 pl-6 text-sm font-semibold text-slate-800">
              Volunteer
            </TableHead>
            <TableHead className="w-[23%] py-3.5 text-sm font-semibold text-slate-800">
              Event &amp; Shift
            </TableHead>
            <TableHead className="w-[18%] py-3.5 text-sm font-semibold text-slate-800">
              Date &amp; Time
            </TableHead>
            <TableHead className="w-[14%] py-3.5 text-center text-sm font-semibold text-slate-800">
              Status
            </TableHead>
            <TableHead className="w-[13%] py-3.5 text-sm font-semibold text-slate-800">
              Notes
            </TableHead>
            <TableHead className="w-[9%] py-3.5 pr-6 text-right text-sm font-semibold text-slate-800">
              Actions
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {!loading && !hasError && items.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="py-12 text-center">
                <p className="text-sm font-semibold text-slate-800">No schedules found</p>
                <p className="mt-1 text-xs text-slate-500">
                  Try adjusting your filters or click &ldquo;+ Assign&rdquo; to assign a volunteer
                  to a shift.
                </p>
              </TableCell>
            </TableRow>
          ) : (
            items.map((item) => (
              <TableRow
                key={`${item.volunteerId}-${item.shiftId}`}
                className="border-b border-slate-200/80 last:border-b-0 hover:bg-slate-50/70"
              >
                {/* Volunteer */}
                <TableCell className="py-3.5 pl-6">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {item.volunteerName}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {item.volunteerEmail || `Volunteer #${item.volunteerId}`}
                  </p>
                </TableCell>

                {/* Event & Shift */}
                <TableCell className="py-3.5">
                  <p className="truncate text-sm font-medium text-slate-900">{item.shiftName}</p>
                  <p className="truncate text-xs text-slate-500">{item.eventTitle}</p>
                </TableCell>

                {/* Date & Time */}
                <TableCell className="py-3.5 text-xs text-slate-700">
                  <p className="flex items-center gap-1.5 font-medium text-slate-800">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                    <span>{item.shiftDateLabel || '—'}</span>
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-slate-500">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{item.timeRange || '—'}</span>
                  </p>
                </TableCell>

                {/* Status */}
                <TableCell className="py-3.5 text-center">
                  <div className="inline-flex flex-wrap items-center justify-center gap-1">
                    <span
                      className={`inline-flex items-center rounded-full px-3 py-0.5 text-[11px] font-bold tracking-wide ${styles[item.state]}`}
                    >
                      {labels[item.state]}
                    </span>

                    {item.isConflict && (
                      <span
                        title={
                          item.conflictWith?.length
                            ? `Overlaps with: ${item.conflictWith.join(', ')}`
                            : 'Time conflict detected'
                        }
                        className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-orange-800"
                      >
                        <AlertTriangle className="h-3 w-3" />
                        CONFLICT
                      </span>
                    )}
                  </div>
                </TableCell>

                {/* Notes */}
                <TableCell className="py-3.5">
                  {item.notes ? (
                    <p className="truncate text-xs text-slate-600" title={item.notes}>
                      {item.notes}
                    </p>
                  ) : (
                    <span className="text-xs text-slate-400">—</span>
                  )}
                </TableCell>

                {/* Actions */}
                <TableCell className="py-3.5 pr-6 text-right">
                  <div className="inline-flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        onEdit({
                          volunteerId: item.volunteerId,
                          volunteerName: item.volunteerName,
                          shiftId: item.shiftId,
                          shiftName: item.shiftName,
                          state: item.state,
                          notes: item.notes,
                        })
                      }
                      aria-label={`Edit ${item.shiftName} for ${item.volunteerName}`}
                      title="Edit schedule"
                      className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() =>
                        onDelete({
                          volunteerId: item.volunteerId,
                          volunteerName: item.volunteerName,
                          shiftId: item.shiftId,
                          shiftName: item.shiftName,
                        })
                      }
                      aria-label={`Remove ${item.shiftName} for ${item.volunteerName}`}
                      title="Remove schedule"
                      className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-red-500 transition hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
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
