import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Plus,
  RotateCcw,
  SquarePen,
  Trash2,
} from 'lucide-react';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import {
  useGetEventsQuery,
  useGetEventCategoriesQuery,
  useSearchEventsQuery,
  useDeleteEventMutation,
  type EventStatus,
} from '@/generated/graphql';

import { HeroBanner } from '@/shared/components/HeroBanner';
import { ActionButton, LinkButton } from '@/shared/components/button';
import {
  DropdownFilter,
  type FilterOption,
  SearchFilter,
  DateRangeFilter,
  FilterReset,
  FilterTabs,
} from '@/shared/components/filter';
import { Badge } from '@/shared/components/Badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/Table';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
type StatusTab = 'ALL' | EventStatus;

const PAGE_SIZE = 8;

const statusVariant: Record<EventStatus, 'success' | 'warning' | 'secondary' | 'destructive'> = {
  UPCOMING: 'success',
  IN_PROGRESS: 'warning',
  DRAFT: 'secondary',
  COMPLETED: 'secondary',
  CANCELLED: 'destructive',
};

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

function parseFilterDate(value: string): Date | undefined {
  if (!value) return undefined;
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d) return undefined;
  return new Date(y, m - 1, d);
}

function formatFilterDate(date?: Date): string {
  if (!date) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function EventsManagementPage() {
  // Lấy danh sách Events từ GraphQL
  const { data: locationsData, refetch: refetchLocations } = useGetEventsQuery({
    fetchPolicy: 'cache-and-network',
  });

  // Lấy danh sách Categories từ GraphQL
  const { data: categoriesData, loading: categoriesLoading } = useGetEventCategoriesQuery({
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
  const [activeTab, setActiveTab] = useState<StatusTab>('ALL');
  const [search, setSearch] = useState('');
  const [location, setLocation] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebouncedValue(search.trim(), 250);

  const filter = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      location: location && location !== 'ALL' ? location : undefined,
      categoryId: category && category !== 'ALL' ? Number(category) : undefined,
      startDateFrom: fromDate || undefined,
      startDateTo: toDate || undefined,
      status: activeTab === 'ALL' ? undefined : activeTab,
    }),
    [activeTab, category, debouncedSearch, fromDate, location, toDate],
  );

  const hasImpossibleDateRange =
    filter.startDateFrom !== undefined &&
    filter.startDateTo !== undefined &&
    filter.startDateFrom > filter.startDateTo;

  const {
    data: searchData,
    previousData,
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

  const searchResult = (searchData ?? previousData)?.searchEvents;
  const events = hasImpossibleDateRange ? [] : (searchResult?.items ?? []);
  const totalCount = hasImpossibleDateRange ? 0 : (searchResult?.totalCount ?? 0);

  // Event đang được chọn để xóa
  const [deleteTarget, setDeleteTarget] = useState<(typeof events)[number] | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const hasActiveFilter =
    activeTab !== 'ALL' ||
    search.trim().length > 0 ||
    (location !== '' && location !== 'ALL') ||
    Boolean(fromDate) ||
    Boolean(toDate) ||
    (category !== '' && category !== 'ALL');

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const currentPage = page;
  const paginatedEvents = events;

  useEffect(() => {
    if (!eventsLoading && searchResult && page > totalPages) setPage(totalPages);
  }, [eventsLoading, searchResult, page, totalPages]);

  function resetPage() {
    setPage(1);
  }

  function handleResetFilters() {
    setActiveTab('ALL');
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
    <div className="min-h-screen bg-[#e2e8e4] pb-16">
      <HeroBanner title="EVENTS" subtitle="Manage and track event shifts" />

      <section className="mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[#C6D1C9] pb-0 sm:flex-row sm:items-end">
          <div>
            <FilterTabs
              ariaLabel="Event status"
              value={activeTab}
              onChange={(tab) => {
                setActiveTab(tab);
                resetPage();
              }}
              className="mt-3 border-b-0"
              items={[
                { value: 'ALL', label: 'All' },
                { value: 'DRAFT', label: 'Draft' },
                { value: 'UPCOMING', label: 'Upcoming' },
                { value: 'IN_PROGRESS', label: 'In progress', tone: 'warning' },
                { value: 'COMPLETED', label: 'Completed' },
                { value: 'CANCELLED', label: 'Cancelled', tone: 'danger' },
              ]}
            />
          </div>

          <div className="pb-3">
            <LinkButton asChild>
              <Link to="/coordinator/events/new">
                <Plus className="h-4 w-4" />
                Create Event
              </Link>
            </LinkButton>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <SearchFilter
            value={search}
            onChange={(value) => {
              setSearch(value);
              resetPage();
            }}
            placeholder="Search an event"
            ariaLabel="Search an event"
            className="min-w-[220px] flex-[1.45]"
          />

          <DropdownFilter
            label="Location"
            placeholder="Location"
            value={location}
            onChange={(value) => {
              setLocation(value);
              resetPage();
            }}
            options={[
              { value: 'ALL', label: 'All Locations' },
              ...locations.map((item): FilterOption => ({ value: item, label: item })),
            ]}
          />
          <DateRangeFilter
            value={{
              from: parseFilterDate(fromDate),
              to: parseFilterDate(toDate),
            }}
            onChange={(range) => {
              setFromDate(formatFilterDate(range?.from));
              setToDate(formatFilterDate(range?.to));
              resetPage();
            }}
            placeholder="Date"
            className="min-w-[220px]"
          />

          <DropdownFilter
            label="Category"
            placeholder="Category"
            value={category}
            disabled={categoriesLoading && !categoriesData}
            onChange={(value) => {
              setCategory(value);
              resetPage();
            }}
            options={[
              { value: 'ALL', label: 'All Categories' },
              ...categories.map((item): FilterOption => ({
                value: String(item.id),
                label: item.categoryName,
              })),
            ]}
          />

          {hasActiveFilter && <FilterReset onClick={handleResetFilters} label="Reset" />}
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
              <ActionButton type="button" onClick={() => refetch()} className="mt-4">
                Try again
              </ActionButton>
            </div>
          ) : paginatedEvents.length === 0 ? (
            <div className="rounded-3xl bg-white px-6 py-14 text-center shadow-2xs">
              <CalendarDays className="mx-auto h-9 w-9 text-[#8B988E]" />
              <h2 className="mt-3 font-semibold text-[#243026]">No events found</h2>
              <p className="mt-1 text-sm text-[#5A685D]">
                Try adjusting your filters or create a new event.
              </p>
              {hasActiveFilter && (
                <ActionButton type="button" onClick={handleResetFilters} className="mt-4">
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset filters
                </ActionButton>
              )}
            </div>
          ) : (
            <Table className="min-w-[820px] table-fixed">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[31%] pl-6 text-xs font-bold">Event</TableHead>
                  <TableHead className="w-[22%] whitespace-nowrap text-xs font-bold">
                    Date
                  </TableHead>
                  <TableHead className="w-[23%] text-xs font-bold">Location</TableHead>
                  <TableHead className="w-[13%] text-center text-xs font-bold">Status</TableHead>
                  <TableHead className="w-[11%] pr-6 text-right text-xs font-bold">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedEvents.map((event) => (
                  <TableRow key={event.id}>
                    <TableCell className="py-3.5 pl-6">
                      <Link
                        to={`/coordinator/events/${event.id}/shifts`}
                        className="block truncate text-sm font-bold text-[#243026] transition hover:text-[#3F5139]"
                      >
                        {event.title}
                      </Link>
                      <p className="mt-0.5 text-xs text-[#6B786E]">
                        {event.category?.categoryName ?? 'Uncategorized'}
                      </p>
                    </TableCell>

                    <TableCell className="whitespace-nowrap py-3.5 text-xs font-medium text-[#3C4A3F]">
                      {formatEventDate(event.startDate)}
                      {event.endDate.slice(0, 10) !== event.startDate.slice(0, 10)
                        ? ` - ${formatEventDate(event.endDate)}`
                        : ''}
                    </TableCell>

                    <TableCell className="py-3.5">
                      <p className="flex items-center gap-1 truncate text-xs font-semibold text-[#243026]">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#5A685D]" />
                        {event.location}
                      </p>
                      <p className="truncate pl-4 text-[11px] text-[#6B786E]">{event.address}</p>
                    </TableCell>

                    <TableCell className="py-3.5 text-center">
                      <Badge variant={statusVariant[event.status]}>{event.status}</Badge>
                    </TableCell>

                    <TableCell className="py-3.5 pr-6">
                      <div className="flex items-center justify-end gap-2">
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
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>

        <div className="mt-5 flex flex-col items-center justify-end gap-3 text-xs text-[#4C5A4F] sm:flex-row">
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
