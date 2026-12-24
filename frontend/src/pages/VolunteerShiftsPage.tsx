import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  useAuthMeQuery,
  useAvailableShiftsQuery,
  useGetMySchedulesQuery,
  useGetEventsQuery,
} from '../generated/graphql';
import { ShiftApplyModal } from '../features/shifts/components/ShiftApplyModal';
import { ShiftEventCard, type ShiftEventItem } from '../features/shifts/components/ShiftEventCard';

export function VolunteerShiftsPage() {
  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [activeEventId, setActiveEventId] = useState<number | null>(null);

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

  const signedUpShiftIds = useMemo(
    () =>
      new Set(
        (mySchedulesData?.mySchedules ?? []).filter((i) => i.isAssigned).map((i) => i.shiftId),
      ),
    [mySchedulesData],
  );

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

  const locationOptions = useMemo(
    () => Array.from(new Set(allEvents.map((e) => e.location).filter(Boolean) as string[])).sort(),
    [allEvents],
  );
  const categoryOptions = useMemo(
    () =>
      Array.from(
        new Set(
          allEvents
            .map((e) => e.category?.categoryName)
            .filter((name): name is string => Boolean(name)),
        ),
      ).sort(),
    [allEvents],
  );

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
    () => upcomingEvents.find((event) => event.id === activeEventId) ?? null,
    [upcomingEvents, activeEventId],
  );

  useEffect(() => {
    if (activeEventId !== null && !activeEvent) setActiveEventId(null);
  }, [activeEventId, activeEvent]);

  const handleScheduleChanged = () => Promise.all([refetchMySchedules(), refetchAvailableShifts()]);

  return (
    <main className="min-h-screen bg-[#E9EFE6] pb-16">
      <section className="bg-[#18251D] px-6 py-12 text-center text-white">
        <div className="mx-auto max-w-3xl">
          <h1 className="text-3xl font-bold uppercase tracking-wider sm:text-4xl">
            Volunteer Shifts
          </h1>
          <p className="mt-2 text-sm text-[#C9D8C5]">
            Browse community opportunities, click any event card to inspect shift slots, and apply
            in one click.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pt-6">
        <Link
          to="/volunteer/homepage"
          className="text-sm font-medium text-[#243026] underline-offset-4 hover:underline"
        >
          &larr; Back to Home
        </Link>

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
            <span className="inline-flex items-center gap-2 rounded-full border border-[#C9D8C5] bg-white px-3 py-1 font-medium text-[#243026]">
              Applied
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#DCE6D8] px-1.5 text-xs font-semibold text-[#18251D]">
                {signedUpShiftIds.size}
              </span>
            </span>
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
              No upcoming events match your filters.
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
    </main>
  );
}
