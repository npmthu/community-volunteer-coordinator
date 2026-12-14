import { CalendarDays } from 'lucide-react';
import { cn } from '@/shared/utils/cn';
import type { EditableSchedule } from './ScheduleFormDialog';

export interface ScheduleSlotItem {
  shiftId: number;
  eventId: number;
  shiftName: string;
  timeRange: string;
  isAssigned: boolean;
  notes?: string | null;
  isConflict: boolean;
  conflictWith?: string[];
}

export interface VolunteerScheduleRow {
  volunteerId: number;
  fullName: string;
  email: string;
  totalHours: number;
  byDay: Map<string, ScheduleSlotItem[]>;
}

interface ScheduleTableProps {
  rows: VolunteerScheduleRow[];
  weekDays: Date[];
  todayKey: string;
  selectedEventId: string;
  loading: boolean;
  hasError: boolean;
  deleting: boolean;
  toDateKey: (date: Date) => string;
  formatDayLabel: (date: Date) => string;
  onQuickAssign: (volunteerId: number, dateKey: string) => void;
  onEdit: (schedule: EditableSchedule) => void;
  onDelete: (target: {
    volunteerId: number;
    volunteerName: string;
    shiftId: number;
    shiftName: string;
  }) => void;
}

export function ScheduleTable({
  rows,
  weekDays,
  todayKey,
  selectedEventId,
  loading,
  hasError,
  deleting,
  toDateKey,
  formatDayLabel,
  onQuickAssign,
  onEdit,
  onDelete,
}: ScheduleTableProps) {
  if (loading && rows.length === 0) {
    return (
      <div className="rounded-3xl bg-white px-6 py-14 text-center shadow-2xs">
        <p className="text-sm text-slate-500">Loading schedules...</p>
      </div>
    );
  }

  if (!loading && rows.length === 0 && !hasError) {
    return (
      <div className="rounded-3xl bg-white px-6 py-14 text-center shadow-2xs">
        <CalendarDays className="mx-auto h-9 w-9 text-slate-400" />
        <h2 className="mt-3 font-semibold text-slate-900">No schedules found</h2>
        <p className="mt-1 text-sm text-slate-500">
          No schedules match the current search or filter criteria.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-3xl bg-white shadow-2xs">
      <table className="w-full min-w-[920px] border-collapse text-left">
        <thead>
          <tr className="bg-[#d6dcd7] text-xs font-semibold text-slate-800">
            <th className="px-5 py-3.5">Volunteer</th>
            <th className="px-3 py-3.5 text-center">Week Hours</th>
            {weekDays.map((day, idx) => {
              const key = toDateKey(day);
              const isToday = key === todayKey;
              return (
                <th
                  key={key}
                  className={cn(
                    'px-3 py-3 text-center',
                    isToday && 'bg-[#c5d1c7] text-emerald-950',
                  )}
                >
                  <div>Day {idx + 1}</div>
                  <div className="text-[11px] font-normal text-slate-600">
                    {formatDayLabel(day)}
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-sm">
          {rows.map((row) => (
            <tr key={row.volunteerId} className="transition-colors hover:bg-slate-50/80">
              <td className="px-5 py-4">
                <div className="font-medium text-slate-900">{row.fullName}</div>
                {row.email && <div className="text-xs text-slate-500">{row.email}</div>}
              </td>
              <td className="px-3 py-4 text-center font-medium text-slate-700">
                {row.totalHours}h
              </td>
              {weekDays.map((day) => {
                const key = toDateKey(day);
                const items = row.byDay.get(key) ?? [];

                return (
                  <td key={key} className="px-2 py-3 text-center align-middle">
                    {items.length === 0 ? (
                      <button
                        type="button"
                        onClick={() => onQuickAssign(row.volunteerId, key)}
                        title={`Assign shift for ${row.fullName} on ${formatDayLabel(day)}`}
                        className="w-full cursor-pointer rounded-xl py-2 text-slate-400 transition-colors hover:bg-[#e5eae6]/70 hover:text-emerald-900"
                      >
                        -
                      </button>
                    ) : (
                      <div className="flex flex-col items-center gap-1.5">
                        {items.map((slot) => {
                          const isSelectedEvent =
                            selectedEventId !== 'ALL' && String(slot.eventId) === selectedEventId;

                          const tooltipParts = [
                            `${slot.shiftName}${slot.timeRange ? ` (${slot.timeRange})` : ''}`,
                            slot.isAssigned ? 'Assigned' : 'Draft',
                            slot.isConflict && slot.conflictWith?.length
                              ? `Overlaps with: ${slot.conflictWith.join(', ')}`
                              : null,
                            slot.notes ? `Note: ${slot.notes}` : null,
                          ].filter(Boolean);

                          return (
                            <div
                              key={`${row.volunteerId}-${slot.shiftId}`}
                              className={cn(
                                'inline-flex items-center gap-1.5 rounded-2xl px-3 py-1.5 text-xs font-medium shadow-2xs',
                                slot.isConflict
                                  ? 'bg-[#e86a24] text-white'
                                  : isSelectedEvent
                                    ? 'bg-[#365b35] text-white'
                                    : 'bg-[#d6dcd7] text-slate-800',
                              )}
                              title={tooltipParts.join(' • ')}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  onEdit({
                                    volunteerId: row.volunteerId,
                                    volunteerName: row.fullName,
                                    shiftId: slot.shiftId,
                                    shiftName: slot.shiftName,
                                    isAssigned: slot.isAssigned,
                                    notes: slot.notes,
                                  })
                                }
                                className="cursor-pointer text-left hover:underline"
                              >
                                <div className="leading-tight">
                                  {slot.shiftName}
                                  {!slot.isAssigned ? ' · Draft' : ''}
                                </div>
                                {slot.timeRange && (
                                  <div
                                    className={cn(
                                      'text-[10px] font-normal',
                                      slot.isConflict || isSelectedEvent
                                        ? 'text-white/85'
                                        : 'text-slate-600',
                                    )}
                                  >
                                    {slot.timeRange}
                                  </div>
                                )}
                              </button>
                              <button
                                type="button"
                                disabled={deleting}
                                onClick={() =>
                                  onDelete({
                                    volunteerId: row.volunteerId,
                                    volunteerName: row.fullName,
                                    shiftId: slot.shiftId,
                                    shiftName: slot.shiftName,
                                  })
                                }
                                aria-label={`Remove ${slot.shiftName}`}
                                className="ml-0.5 cursor-pointer opacity-75 hover:opacity-100 disabled:opacity-40"
                              >
                                ×
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
