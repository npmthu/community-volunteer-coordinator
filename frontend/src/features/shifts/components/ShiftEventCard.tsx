import type { AvailableShiftsQuery } from '../../../generated/graphql';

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

function getDurationLabel(start?: string | null, end?: string | null) {
  if (!start || !end) return null;
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  if (Number.isNaN(s) || Number.isNaN(e)) return null;
  const days = Math.max(1, Math.round((e - s) / (1000 * 60 * 60 * 24)) + 1);
  return `${days} ${days === 1 ? 'day' : 'days'}`;
}

export function ShiftEventCard({ event, onView }: ShiftEventCardProps) {
  const categoryName = event.category?.categoryName ?? 'General';
  const durationLabel = getDurationLabel(event.startDate, event.endDate);

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#C9D8C5] bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative flex h-36 w-full flex-col justify-between bg-gradient-to-br from-[#18251D] via-[#273B2E] to-[#3D552C] p-4 text-white">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-[#E8F0E5]">
            {categoryName}
          </span>
          <span className="rounded-full bg-[#E1EBDD] px-2.5 py-0.5 text-[10px] font-semibold text-[#243026]">
            {event.status}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
          <span className="rounded-full bg-black/25 px-2.5 py-0.5 text-white">
            {event.totalSlotsLeft} slots left
          </span>
          {event.hasSignedUp && (
            <span className="rounded-full bg-[#5B8A3C] px-2.5 py-0.5 text-white">Joined</span>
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
              <dd className="line-clamp-1 font-medium text-[#243026]">{event.location || 'TBA'}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="font-medium text-[#6B7A6E]">Duration</dt>
              <dd className="font-medium text-[#243026]">
                {durationLabel ??
                  `${event.shifts.length} shift${event.shifts.length === 1 ? '' : 's'}`}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="font-medium text-[#6B7A6E]">Start Date</dt>
              <dd className="font-medium text-[#243026]">{event.startDate || 'TBA'}</dd>
            </div>
          </dl>
        </div>

        <button
          type="button"
          onClick={() => onView(event)}
          className="mt-4 w-full rounded-xl bg-[#273B2E] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#18251D]"
        >
          View
        </button>
      </div>
    </article>
  );
}
