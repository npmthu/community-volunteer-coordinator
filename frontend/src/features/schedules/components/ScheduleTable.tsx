import type { ScheduleState } from '@/generated/graphql';
import { AlertTriangle, Calendar, Clock, Pencil, Trash2 } from 'lucide-react';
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
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="h-20 animate-pulse rounded-3xl bg-white/80 px-6 py-4 shadow-2xs"
          />
        ))}
      </div>
    );
  }

  if (!loading && !hasError && items.length === 0) {
    return (
      <div className="rounded-3xl bg-white px-6 py-14 text-center shadow-2xs">
        <p className="text-base font-semibold text-slate-800">No schedules found</p>
        <p className="mt-1 text-sm text-slate-500">
          Try adjusting your filters or click &ldquo;+ Assign&rdquo; to assign a volunteer to a
          shift.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[860px]">
        {/* Table column header pill — đồng bộ với trang Events */}
        <div className="mb-3 grid grid-cols-[1.4fr_1.5fr_1.2fr_1fr_1.2fr_90px] items-center gap-4 rounded-full bg-[#d6dcd7] px-6 py-3 text-xs font-semibold tracking-wide text-slate-700">
          <span>Volunteer</span>
          <span>Event &amp; Shift</span>
          <span>Date &amp; Time</span>
          <span>Status</span>
          <span>Notes</span>
          <span className="text-right">Actions</span>
        </div>

        {/* Row cards */}
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={`${item.volunteerId}-${item.shiftId}`}
              className="grid grid-cols-[1.4fr_1.5fr_1.2fr_1fr_1.2fr_90px] items-center gap-4 rounded-3xl bg-white px-6 py-4 shadow-2xs transition hover:shadow-sm"
            >
              {/* Volunteer */}
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900">{item.volunteerName}</p>
                <p className="truncate text-xs text-slate-500">
                  {item.volunteerEmail || `Volunteer #${item.volunteerId}`}
                </p>
              </div>

              {/* Event & Shift */}
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900">{item.shiftName}</p>
                <p className="truncate text-xs text-slate-500">{item.eventTitle}</p>
              </div>

              {/* Date & Time */}
              <div className="space-y-0.5 text-xs text-slate-700">
                <p className="flex items-center gap-1.5 font-medium text-slate-800">
                  <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                  <span>{item.shiftDateLabel || '—'}</span>
                </p>
                <p className="flex items-center gap-1.5 text-slate-500">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span>{item.timeRange || '—'}</span>
                </p>
              </div>

              {/* Status badges */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${styles[item.state]}`}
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
                    className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-1 text-xs font-semibold text-orange-800"
                  >
                    <AlertTriangle className="h-3 w-3" />
                    CONFLICT
                  </span>
                )}
              </div>

              {/* Notes */}
              <div className="min-w-0">
                {item.notes ? (
                  <p className="truncate text-xs text-slate-600" title={item.notes}>
                    {item.notes}
                  </p>
                ) : (
                  <span className="text-xs text-slate-400">—</span>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2">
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
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
