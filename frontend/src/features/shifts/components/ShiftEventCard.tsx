import type { AvailableShiftsQuery } from '../../../generated/graphql';
import { Button } from '@/shared/components/button';

type AvailableShiftRow = AvailableShiftsQuery['availableShifts'][number];

export type ShiftEventItem = {
  id: number;
  title: string;
  status: string;
  category?: { categoryName: string } | null;
  location?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  description?: string | null;
  shifts: AvailableShiftRow[];
  totalSlotsLeft: number;
  hasConflict: boolean;
  hasSignedUp: boolean;
};

type ShiftEventCardProps = {
  event: ShiftEventItem;
  onView: (event: ShiftEventItem) => void;
};

function formatStartDate(value?: string | null): string {
  if (!value) return 'TBA';
  const trimmed = value.trim();
  const isoMatch = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
  if (isoMatch) return isoMatch[1];

  const numeric = /^\d+$/.test(trimmed) ? Number(trimmed) : Date.parse(trimmed);
  if (Number.isNaN(numeric)) return 'TBA';

  const date = new Date(numeric);
  if (Number.isNaN(date.getTime())) return 'TBA';
  return date.toISOString().slice(0, 10);
}

export function ShiftEventCard({ event, onView }: ShiftEventCardProps) {
  const categoryName = event.category?.categoryName?.trim() || null;
  const locationLabel = event.location?.trim() || '—';

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#C9D8C5] bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative flex h-36 w-full flex-col justify-between bg-gradient-to-br from-[#18251D] via-[#273B2E] to-[#3D552C] p-4 text-white">
        <div className="flex items-center justify-between gap-2">
          {categoryName ? (
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-[#E8F0E5]">
              {categoryName}
            </span>
          ) : (
            <span />
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
          <span className="rounded-full bg-black/25 px-2.5 py-0.5 text-white">
            {event.totalSlotsLeft} slots left
          </span>
          {event.hasSignedUp && (
            <span className="rounded-full bg-[#5B8A3C] px-2.5 py-0.5 text-white">Joined</span>
          )}
          {event.shifts.some((shift) => shift.viewerWaitlisted) && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-950">
              Waitlisted
            </span>
          )}
          {!event.hasSignedUp && event.hasConflict && (
            <span className="rounded-full bg-amber-200 px-2.5 py-0.5 text-amber-950">Conflict</span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div className="space-y-2">
          <h2 className="line-clamp-2 text-base font-semibold leading-snug text-[#18251D]">
            {event.title}
          </h2>

          <dl className="space-y-1 text-xs text-[#4A5A4E]">
            <div className="flex items-center justify-between gap-2">
              <dt className="font-medium text-[#6B7A6E]">Location</dt>
              <dd className="line-clamp-1 font-medium text-[#243026]">{locationLabel}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="font-medium text-[#6B7A6E]">Start Date</dt>
              <dd className="font-medium text-[#243026]">{formatStartDate(event.startDate)}</dd>
            </div>
          </dl>
        </div>

        <Button
          type="button"
          onClick={() => onView(event)}
          className="mt-4 w-full rounded-xl bg-[#273B2E] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#18251D]"
        >
          View
        </Button>
      </div>
    </article>
  );
}
