import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  SquarePen,
  Trash2,
  X,
} from 'lucide-react';
import { Badge } from '@/shared/components/Badge';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/Select';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import {
  useGetEventsQuery,
  useGetEventCategoriesQuery,
  useSearchEventsQuery,
  useDeleteEventMutation,
  type EventStatus,
} from '@/generated/graphql';

type TimeTab = 'ALL' | 'PAST' | 'PRESENT' | 'UPCOMING';

const TIME_TABS: TimeTab[] = ['ALL', 'PAST', 'PRESENT', 'UPCOMING'];
const PAGE_SIZE = 8;

const statusVariant: Record<EventStatus, 'success' | 'warning' | 'secondary' | 'destructive'> = {
  UPCOMING: 'success',
  IN_PROGRESS: 'warning',
  DRAFT: 'secondary',
  COMPLETED: 'secondary',
  CANCELLED: 'destructive',
};

function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function shiftIsoDate(value: string, days: number): string {
  const date = new Date(`${value}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function minIsoDate(...values: Array<string | undefined>): string | undefined {
  const dates = values.filter((value): value is string => value !== undefined);
  return dates.length > 0 ? dates.sort()[0] : undefined;
}

function maxIsoDate(...values: Array<string | undefined>): string | undefined {
  const dates = values.filter((value): value is string => value !== undefined);
  return dates.length > 0 ? dates.sort().at(-1) : undefined;
}

function formatEventDate(value: string): string {
  if (!value) return '—';

  const date = new Date(`${value.slice(0, 10)}T00:00:00`);

  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function EventsManagementPage() {
  // Lấy danh sách Events từ GraphQL
  const { data: locationsData, refetch: refetchLocations } = useGetEventsQuery({
    fetchPolicy: 'cache-and-network',
  });

  // Lấy danh sách Categories từ GraphQL
  const {
    data: categoriesData,
    loading: categoriesLoading,
    error: categoriesError,
  } = useGetEventCategoriesQuery({
    fetchPolicy: 'cache-and-network',
  });

  const categories = useMemo(
    () => categoriesData?.eventCategories ?? [],
    [categoriesData?.eventCategories],
  );
  const locations = useMemo(
    () => [...new Set((locationsData?.events ?? []).map((event) => event.location))].sort(),
    [locationsData?.events],
  );

  // Mutation xóa Event
  const [deleteEventMutation, { loading: isDeleting }] = useDeleteEventMutation();

  // State của bộ lọc và phân trang
  const [activeTab, setActiveTab] = useState<TimeTab>('ALL');
  const [search, setSearch] = useState('');
  const [location, setLocation] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebouncedValue(search.trim(), 250);
  const today = useMemo(() => getTodayIsoDate(), []);

  const filter = useMemo(() => {
    let startDateFrom: string | undefined;
    let startDateTo = toDate || undefined;
    let endDateFrom = fromDate || undefined;
    let endDateTo: string | undefined;

    if (activeTab === 'PAST') {
      endDateTo = shiftIsoDate(today, -1);
    } else if (activeTab === 'PRESENT') {
      startDateTo = minIsoDate(startDateTo, today);
      endDateFrom = maxIsoDate(endDateFrom, today);
    } else if (activeTab === 'UPCOMING') {
      startDateFrom = maxIsoDate(startDateFrom, shiftIsoDate(today, 1));
    }

    return {
      search: debouncedSearch || undefined,
      location: location && location !== 'ALL' ? location : undefined,
      categoryId: category && category !== 'ALL' ? Number(category) : undefined,
      startDateFrom,
      startDateTo,
      endDateFrom,
      endDateTo,
    };
  }, [activeTab, category, debouncedSearch, fromDate, location, toDate, today]);

  const hasImpossibleDateRange =
    (filter.startDateFrom !== undefined &&
      filter.startDateTo !== undefined &&
      filter.startDateFrom > filter.startDateTo) ||
    (filter.endDateFrom !== undefined &&
      filter.endDateTo !== undefined &&
      filter.endDateFrom > filter.endDateTo);

  const {
    data: searchData,
    loading: eventsLoading,
    error: eventsError,
    refetch,
  } = useSearchEventsQuery({
    variables: {
      filter,
      page: { page, limit: PAGE_SIZE },
      sort: { field: 'CREATED_AT', direction: 'DESC' },
    },
    skip: hasImpossibleDateRange,
    fetchPolicy: 'cache-and-network',
    notifyOnNetworkStatusChange: true,
  });

  const searchResult = searchData?.searchEvents;
  const events = hasImpossibleDateRange ? [] : (searchResult?.items ?? []);
  const totalCount = hasImpossibleDateRange ? 0 : (searchResult?.totalCount ?? 0);

  // Event đang được chọn để xóa
  const [deleteTarget, setDeleteTarget] = useState<(typeof events)[number] | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const hasActiveFilter =
    search.trim().length > 0 ||
    (location !== '' && location !== 'ALL') ||
    Boolean(fromDate) ||
    Boolean(toDate) ||
    (category !== '' && category !== 'ALL');

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const currentPage = page;
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const paginatedEvents = events;

  const showingFrom = totalCount === 0 ? 0 : startIndex + 1;
  const showingTo = Math.min(startIndex + paginatedEvents.length, totalCount);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  function resetPage() {
    setPage(1);
  }

  function handleResetFilters() {
    setSearch('');
    setLocation('');
    setFromDate('');
    setToDate('');
    setCategory('');
    setPage(1);
  }

  async function deleteEvent() {
    if (!deleteTarget) return;

    try {
      setDeleteError(null);

      await deleteEventMutation({
        variables: {
          id: deleteTarget.id,
        },
      });

      setDeleteTarget(null);

      try {
        await Promise.all([refetch(), refetchLocations()]);
      } catch (error) {
        console.error('Failed to refresh events:', error);
      }
    } catch (error) {
      console.error('Failed to delete event:', error);

      setDeleteError(
        error instanceof Error ? error.message : 'Failed to delete event. Please try again.',
      );
    }
  }

  return (
    <div className="min-h-screen bg-[#E2EBE4] text-[#243026]">
      <div className="relative overflow-hidden bg-[#1E2620] px-4 py-14 text-center text-white sm:py-16">
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(circle at top, rgba(88, 112, 92, 0.38),rgba(20, 26, 22, 0.92))',
          }}
        />
        <div className="relative mx-auto max-w-4xl">
          <h1 className="text-3xl font-extrabold tracking-wide uppercase sm:text-4xl">EVENTS</h1>
          <p className="mt-2 text-sm text-white/80 sm:text-base">Manage and track event shifts</p>
        </div>
      </div>

      <section className="mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[#C6D1C9] pb-0 sm:flex-row sm:items-end">
          <div>
            <Link
              to="/coordinator/homepage"
              className="font-semibold text-slate-800 underline underline-offset-4 hover:text-emerald-800"
            >
              ← Back to Home
            </Link>

            <div className="mt-3 flex items-center gap-2 sm:gap-5">
              {TIME_TABS.map((tab) => {
                const isActive = activeTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab);
                      resetPage();
                    }}
                    className={`cursor-pointer border-b-[3px] px-3 pb-2.5 text-xs font-bold tracking-wider transition ${
                      isActive
                        ? 'border-[#3F5139] text-[#243026]'
                        : 'border-transparent text-[#5A685D] hover:text-[#243026]'
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pb-3">
            <Link
              to="/coordinator/events/new"
              className="inline-flex items-center gap-2 rounded-full bg-[#3F5139] px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#33422E]"
            >
              <Plus className="h-4 w-4" />
              Create Event
            </Link>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-[1.45]">
            <input
              aria-label="Search an event"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                resetPage();
              }}
              placeholder="Search an event"
              className="h-10 w-full rounded-full border border-transparent bg-white pl-4 pr-16 text-sm text-[#243026] placeholder:text-[#7A877D] shadow-2xs outline-none focus:border-[#3F5139]"
            />
            {search.length > 0 && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearch('');
                  resetPage();
                }}
                className="absolute right-9 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-1 text-[#7A877D] transition hover:bg-[#E2EBE4] hover:text-[#243026]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A685D]" />
          </div>

          <div className="min-w-[140px] flex-1">
            <Select
              value={location}
              onValueChange={(value) => {
                setLocation(value);
                resetPage();
              }}
            >
              <SelectTrigger
                aria-label="Location"
                className="h-10 w-full rounded-full border-transparent bg-white px-4 text-sm text-[#243026] shadow-2xs data-placeholder:text-[#7A877D]"
              >
                <SelectValue placeholder="Location" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Locations</SelectItem>
                {locations.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="min-w-[135px] flex-1">
            <input
              type={fromDate ? 'date' : 'text'}
              onFocus={(e) => {
                e.currentTarget.type = 'date';
              }}
              onBlur={(e) => {
                if (!e.currentTarget.value) e.currentTarget.type = 'text';
              }}
              placeholder="From Date"
              aria-label="From Date"
              value={fromDate}
              onChange={(event) => {
                setFromDate(event.target.value);
                resetPage();
              }}
              className="h-10 w-full rounded-full border border-transparent bg-white px-4 text-sm text-[#243026] placeholder:text-[#7A877D] shadow-2xs outline-none focus:border-[#3F5139]"
            />
          </div>

          <div className="min-w-[135px] flex-1">
            <input
              type={toDate ? 'date' : 'text'}
              onFocus={(e) => {
                e.currentTarget.type = 'date';
              }}
              onBlur={(e) => {
                if (!e.currentTarget.value) e.currentTarget.type = 'text';
              }}
              placeholder="To Date"
              aria-label="To Date"
              min={fromDate || undefined}
              value={toDate}
              onChange={(event) => {
                setToDate(event.target.value);
                resetPage();
              }}
              className="h-10 w-full rounded-full border border-transparent bg-white px-4 text-sm text-[#243026] placeholder:text-[#7A877D] shadow-2xs outline-none focus:border-[#3F5139]"
            />
          </div>

          <div className="min-w-[140px] flex-1">
            <Select
              value={category}
              onValueChange={(value) => {
                setCategory(value);
                resetPage();
              }}
            >
              <SelectTrigger
                aria-label="Category"
                className="h-10 w-full rounded-full border-transparent bg-white px-4 text-sm text-[#243026] shadow-2xs data-placeholder:text-[#7A877D]"
              >
                <SelectValue placeholder="Category" />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="ALL">All Categories</SelectItem>

                {categoriesLoading && !categoriesData ? (
                  <SelectItem value="__loading__" disabled>
                    Loading categories...
                  </SelectItem>
                ) : categoriesError && !categoriesData ? (
                  <SelectItem value="__error__" disabled>
                    Unable to load categories
                  </SelectItem>
                ) : (
                  categories.map((item) => (
                    <SelectItem key={item.id} value={String(item.id)}>
                      {item.categoryName}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[#B8C4BA] bg-white px-4 text-xs font-semibold text-[#243026] transition hover:bg-[#F3F6F4]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
        <div className="mt-5 hidden grid-cols-[minmax(0,2.2fr)_1.1fr_1.2fr_120px_90px] items-center gap-4 rounded-full bg-[#CBD4CD] px-6 py-3 text-xs font-bold text-[#243026] md:grid">
          <span>Event</span>
          <span>Date</span>
          <span>Location</span>
          <span className="text-center">Status</span>
          <span className="text-right">Actions</span>
        </div>

        <div className="mt-3 space-y-2.5">
          {eventsLoading && !searchResult ? (
            <div className="rounded-3xl bg-white px-6 py-14 text-center shadow-2xs">
              <p className="text-sm text-[#5A685D]">Loading events...</p>
            </div>
          ) : eventsError && !searchResult ? (
            <div className="rounded-3xl bg-white px-6 py-14 text-center shadow-2xs">
              <h2 className="font-semibold text-[#243026]">Unable to load events</h2>
              <p className="mt-1 text-sm text-[#5A685D]" role="alert">
                {eventsError.message}
              </p>
              <button
                type="button"
                onClick={() => refetch()}
                className="mt-4 rounded-full bg-[#3F5139] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#32432D]"
              >
                Try again
              </button>
            </div>
          ) : paginatedEvents.length === 0 ? (
            <div className="rounded-3xl bg-white px-6 py-14 text-center shadow-2xs">
              <CalendarDays className="mx-auto h-9 w-9 text-[#8B988E]" />
              <h2 className="mt-3 font-semibold text-[#243026]">No events found</h2>
              <p className="mt-1 text-sm text-[#5A685D]">
                Try adjusting your filters or create a new event.
              </p>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#3F5139] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#33422E]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset filters
                </button>
              )}
            </div>
          ) : (
            paginatedEvents.map((event) => (
              <div
                key={event.id}
                className="grid gap-3 rounded-2xl bg-white px-6 py-3.5 shadow-2xs transition hover:shadow-xs md:grid-cols-[minmax(0,2.2fr)_1.1fr_1.2fr_120px_90px] md:items-center md:gap-4 md:rounded-full"
              >
                <div className="min-w-0">
                  <Link
                    to={`/coordinator/events/${event.id}/shifts`}
                    className="block truncate text-sm font-bold text-[#243026] transition hover:text-[#3F5139]"
                  >
                    {event.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-[#6B786E]">
                    {event.category?.categoryName ?? 'Uncategorized'}
                  </p>
                </div>

                <span className="text-xs font-medium text-[#3C4A3F]">
                  {formatEventDate(event.startDate)}
                  {event.endDate.slice(0, 10) !== event.startDate.slice(0, 10)
                    ? ` - ${formatEventDate(event.endDate)}`
                    : ''}
                </span>

                <div className="min-w-0">
                  <p className="flex items-center gap-1 truncate text-xs font-semibold text-[#243026]">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#5A685D]" />
                    {event.location}
                  </p>
                  <p className="truncate pl-4 text-[11px] text-[#6B786E]">{event.address}</p>
                </div>

                <div className="md:text-center">
                  <Badge variant={statusVariant[event.status]}>{event.status}</Badge>
                </div>

                <div className="flex items-center gap-2 md:justify-end">
                  <Link
                    aria-label={`Edit ${event.title}`}
                    to={`/coordinator/events/${event.id}/edit`}
                    className="rounded-lg p-1.5 text-[#3C4A3F] transition hover:bg-[#E2EBE4] hover:text-[#243026]"
                  >
                    <SquarePen className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    aria-label={`Delete ${event.title}`}
                    onClick={() => setDeleteTarget(event)}
                    className="cursor-pointer rounded-lg p-1.5 text-red-600 transition hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="mt-5 flex flex-col items-center justify-between gap-3 text-xs text-[#4C5A4F] sm:flex-row">
          <p>
            Showing <span className="font-bold text-[#243026]">{showingFrom}</span> to{' '}
            <span className="font-bold text-[#243026]">{showingTo}</span> of{' '}
            <span className="font-bold text-[#243026]">{totalCount}</span> events
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous page"
              disabled={currentPage <= 1}
              onClick={() => setPage(Math.max(1, currentPage - 1))}
              className="grid h-7 w-7 cursor-pointer place-items-center rounded-full text-[#3C4A3F] transition hover:bg-[#CBD4CD] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
              <button
                key={pageNumber}
                type="button"
                onClick={() => setPage(pageNumber)}
                className={`grid h-7 w-7 cursor-pointer place-items-center rounded-full text-xs font-bold transition ${
                  pageNumber === currentPage
                    ? 'bg-[#3F5139] text-white shadow-2xs'
                    : 'text-[#3C4A3F] hover:bg-[#CBD4CD]'
                }`}
              >
                {pageNumber}
              </button>
            ))}

            <button
              type="button"
              aria-label="Next page"
              disabled={currentPage >= totalPages}
              onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
              className="grid h-7 w-7 cursor-pointer place-items-center rounded-full text-[#3C4A3F] transition hover:bg-[#CBD4CD] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => {
          if (isDeleting) return;
          setDeleteTarget(null);
          setDeleteError(null);
        }}
        onConfirm={deleteEvent}
        title="Delete event?"
        confirmLabel="Delete event"
        isPending={isDeleting}
        pendingLabel="Deleting..."
      >
        <p>
          Are you sure you want to permanently delete "{deleteTarget?.title}"? This action cannot be
          undone.
        </p>

        {deleteError && (
          <p className="mt-3 text-sm text-red-600" role="alert">
            {deleteError}
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}
