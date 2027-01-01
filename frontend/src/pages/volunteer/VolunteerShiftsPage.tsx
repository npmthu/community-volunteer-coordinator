import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Calendar, CheckCircle2, Clock, X } from 'lucide-react';
import {
  useAuthMeQuery,
  useAvailableShiftsQuery,
  useGetMySchedulesQuery,
  useGetEventsQuery,
  useGetEventCategoriesQuery,
} from '../../generated/graphql';
import { ShiftApplyModal } from '../../features/shifts/components/ShiftApplyModal';
import {
  ShiftEventCard,
  type ShiftEventItem,
} from '../../features/shifts/components/ShiftEventCard';
import { HeroBanner } from '@/shared/components/HeroBanner';

export function VolunteerShiftsPage() {
  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [activeEventId, setActiveEventId] = useState<number | null>(null);
  const [appliedModalOpen, setAppliedModalOpen] = useState(false);

  const { data: authData } = useAuthMeQuery();
  const volunteerId = authData?.me?.id ?? null;

  const { data: mySchedulesData, refetch: refetchMySchedules } = useGetMySchedulesQuery({
    skip: !volunteerId,
  });
  const {
    data,
    loading,
    error,
    refetch: refetchAvailableShifts,
  } = useAvailableShiftsQuery({
    variables: { filter: { search: search.trim() || undefined, onlyAvailable } },
    fetchPolicy: 'cache-and-network',
  });
  const { data: eventsData } = useGetEventsQuery({
    fetchPolicy: 'cache-and-network',
  });
  const { data: categoriesData } = useGetEventCategoriesQuery();

  const eventMetaById = useMemo(() => {
    const map = new Map<
      number,
      {
        title: string;
        status: string;
        category: { categoryName: string } | null;
        location: string | null;
        startDate?: string | null;
        endDate?: string | null;
      }
    >();
    for (const ev of eventsData?.events ?? []) {
      map.set(ev.id, {
        title: ev.title,
        status: String(ev.status),
        category: ev.category ? { categoryName: ev.category.categoryName } : null,
        location: ev.location ?? null,
        startDate: ev.startDate,
        endDate: ev.endDate,
      });
    }
    return map;
  }, [eventsData]);

  const mySchedules = useMemo(() => mySchedulesData?.mySchedules ?? [], [mySchedulesData]);

  const signedUpShiftIds = useMemo(() => new Set(mySchedules.map((i) => i.shiftId)), [mySchedules]);

  const allEvents = useMemo<ShiftEventItem[]>(() => {
    const grouped = new Map<number, ShiftEventItem>();
    for (const shift of data?.availableShifts ?? []) {
      const isSignedUp = shift.viewerSignedUp || signedUpShiftIds.has(shift.id);
      const conflict = !isSignedUp && shift.hasTimeConflict;
      const meta = eventMetaById.get(shift.eventId);
      const existing = grouped.get(shift.eventId);

      if (!existing) {
        grouped.set(shift.eventId, {
          id: shift.eventId,
          title: meta?.title?.trim() || `Event #${shift.eventId}`,
          status: meta?.status ?? '',
          category: meta?.category ?? null,
          location: meta?.location ?? null,
          startDate: meta?.startDate ?? shift.shiftDate,
          endDate: meta?.endDate ?? shift.shiftDate,
          description: shift.description,
          shifts: [shift],
          totalSlotsLeft: Math.max(shift.slotsLeft, 0),
          hasConflict: conflict,
          hasSignedUp: isSignedUp,
        });
      } else {
        existing.shifts.push(shift);
        existing.totalSlotsLeft += Math.max(shift.slotsLeft, 0);
        existing.hasConflict = existing.hasConflict || conflict;
        existing.hasSignedUp = existing.hasSignedUp || isSignedUp;
        if (!existing.location && meta?.location) existing.location = meta.location;
        if (!existing.category && meta?.category) existing.category = meta.category;
        if (existing.title.startsWith('Event #') && meta?.title) existing.title = meta.title;
        if (shift.shiftDate < (existing.startDate ?? shift.shiftDate))
          existing.startDate = shift.shiftDate;
        if (shift.shiftDate > (existing.endDate ?? shift.shiftDate))
          existing.endDate = shift.shiftDate;
        if (!existing.description && shift.description) existing.description = shift.description;
      }
    }
    return Array.from(grouped.values());
  }, [data?.availableShifts, eventMetaById, signedUpShiftIds]);

  const openEventIds = useMemo(() => new Set(allEvents.map((ev) => ev.id)), [allEvents]);

  const locationOptions = useMemo(
    () => Array.from(new Set(allEvents.map((e) => e.location).filter(Boolean) as string[])).sort(),
    [allEvents],
  );

  const categoryOptions = useMemo(() => {
    const names = new Set<string>();
    for (const cat of categoriesData?.eventCategories ?? []) {
      if (cat.categoryName) names.add(cat.categoryName);
    }
    for (const ev of eventsData?.events ?? []) {
      if (ev.category?.categoryName) names.add(ev.category.categoryName);
    }
    return Array.from(names).sort();
  }, [categoriesData, eventsData]);

  const upcomingEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allEvents.filter((event) => {
      const matchSearch =
        !q ||
        event.title.toLowerCase().includes(q) ||
        event.shifts.some((s) => s.shiftName.toLowerCase().includes(q));
      const matchLoc = !locationFilter || event.location === locationFilter;
      const matchCat = !categoryFilter || event.category?.categoryName === categoryFilter;
      return matchSearch && matchLoc && matchCat;
    });
  }, [allEvents, search, locationFilter, categoryFilter]);

  const activeEvent = useMemo(
    () => allEvents.find((event) => event.id === activeEventId) ?? null,
    [allEvents, activeEventId],
  );

  useEffect(() => {
    if (activeEventId !== null && !activeEvent) setActiveEventId(null);
  }, [activeEventId, activeEvent]);

  const handleScheduleChanged = () => Promise.all([refetchMySchedules(), refetchAvailableShifts()]);

  function handleOpenShiftFromApplied(eventId: number) {
    setAppliedModalOpen(false);
    setActiveEventId(eventId);
  }

  return (
    <main className="min-h-screen bg-[#E9EFE6] pb-16">
      <HeroBanner
        title="VOLUNTEER SHIFTS"
        subtitle="Browse community opportunities, click any event card to inspect shift slots, and apply in one click."
      />

      <section className="mx-auto max-w-7xl px-6 pt-6">
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-12">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search events"
            aria-label="Search events"
            className="rounded-full border border-[#C9D8C5] bg-white px-4 py-2.5 text-sm text-[#243026] outline-none focus:border-[#273B2E] md:col-span-6"
          />
          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            aria-label="Location"
            className="rounded-full border border-[#C9D8C5] bg-white px-4 py-2.5 text-sm text-[#243026] outline-none focus:border-[#273B2E] md:col-span-3"
          >
            <option value="">Location</option>
            {locationOptions.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Categories"
            className="rounded-full border border-[#C9D8C5] bg-white px-4 py-2.5 text-sm text-[#243026] outline-none focus:border-[#273B2E] md:col-span-3"
          >
            <option value="">Categories</option>
            {categoryOptions.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-sm">
            <button
              type="button"
              onClick={() => setAppliedModalOpen(true)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#C9D8C5] bg-white px-3.5 py-1 font-medium text-[#243026] transition hover:border-[#273B2E] hover:bg-[#F4F8F2]"
            >
              Applied
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#DCE6D8] px-1.5 text-xs font-semibold text-[#18251D]">
                {mySchedules.length}
              </span>
            </button>
            <span className="text-[#5A685D]">
              {upcomingEvents.length} {upcomingEvents.length === 1 ? 'event' : 'events'}
            </span>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#243026]">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#273B2E]"
            />
            Only available slots
          </label>
        </div>

        <div className="mt-6">
          {loading && <p className="text-sm text-[#5A685D]">Loading events...</p>}
          {error && <p className="text-sm text-red-600">{error.message}</p>}
          {!loading && !error && upcomingEvents.length === 0 && (
            <div className="rounded-2xl border border-[#C9D8C5] bg-white p-10 text-center text-sm text-[#5A685D]">
              {categoryFilter ? (
                <div className="space-y-3">
                  <p>
                    There are currently no upcoming events in{' '}
                    <span className="font-semibold text-[#243026]">{categoryFilter}</span>. You can
                    browse all currently available events instead.
                  </p>
                  <button
                    type="button"
                    onClick={() => setCategoryFilter('')}
                    className="cursor-pointer rounded-full bg-[#273B2E] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#1E2E24]"
                  >
                    View all available events
                  </button>
                </div>
              ) : (
                'No upcoming events match your filters.'
              )}
            </div>
          )}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {upcomingEvents.map((event) => (
              <ShiftEventCard
                key={event.id}
                event={event}
                onView={(selected) => setActiveEventId(selected.id)}
              />
            ))}
          </div>
        </div>
      </section>

      <ShiftApplyModal
        event={activeEvent}
        volunteerId={volunteerId}
        signedUpShiftIds={signedUpShiftIds}
        onClose={() => setActiveEventId(null)}
        onScheduleChanged={handleScheduleChanged}
      />

      {appliedModalOpen && (
        <div
          onClick={() => setAppliedModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-3xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  My Applied Shifts ({mySchedules.length})
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  All shifts you have applied for or been assigned to
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAppliedModalOpen(false)}
                aria-label="Close modal"
                className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1">
              {mySchedules.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">
                  You haven&apos;t applied to any shifts yet.
                </div>
              ) : (
                mySchedules.map((item) => {
                  const eventId = item.shift?.eventId;
                  const eventMeta = eventId ? eventMetaById.get(eventId) : undefined;
                  const canManageShift = eventId !== undefined && openEventIds.has(eventId);

                  return (
                    <div
                      key={`${item.volunteerId}-${item.shiftId}`}
                      onClick={() => {
                        if (canManageShift && eventId !== undefined) {
                          handleOpenShiftFromApplied(eventId);
                        }
                      }}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 transition ${
                        canManageShift
                          ? 'cursor-pointer hover:border-[#273B2E]/50 hover:bg-white hover:shadow-2xs'
                          : ''
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900">
                            {eventMeta?.title ?? `Event #${eventId ?? ''}`}
                          </span>
                          {item.isAssigned ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                              <CheckCircle2 className="h-3 w-3" />
                              ASSIGNED
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                              <Clock className="h-3 w-3" />
                              PENDING
                            </span>
                          )}
                        </div>

                        <p className="text-xs font-medium text-slate-700">
                          {item.shift?.shiftName ?? `Shift #${item.shiftId}`}
                        </p>

                        {item.shift?.shiftDate && (
                          <p className="flex items-center gap-1.5 text-xs text-slate-500">
                            <Calendar className="h-3.5 w-3.5" />
                            <span>{item.shift.shiftDate.slice(0, 10)}</span>
                            {item.shift.startTime && item.shift.endTime && (
                              <span>
                                · {item.shift.startTime.slice(0, 5)} –{' '}
                                {item.shift.endTime.slice(0, 5)}
                              </span>
                            )}
                          </p>
                        )}
                      </div>

                      {canManageShift && eventId !== undefined && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenShiftFromApplied(eventId);
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#C9D8C5] bg-white px-4 py-1.5 text-xs font-semibold text-[#273B2E] transition hover:bg-[#273B2E] hover:text-white"
                        >
                          Manage Shift
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
