import { Calendar, MapPin } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { type FilterConfig, SearchFilterBar } from '@/shared/components/SearchFilterBar';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';

type EventStatus = 'UPCOMING' | 'ONGOING' | 'COMPLETED';

interface VolunteerEventItem {
  id: string;
  title: string;
  location: string;
  category: string;
  status: EventStatus;
  date: string;
  description: string;
}

const MOCK_EVENTS: VolunteerEventItem[] = [
  {
    id: 'evt-1',
    title: 'District 1 Riverbank Cleanup',
    location: 'Bach Dang Wharf, District 1',
    category: 'Environment',
    status: 'ONGOING',
    date: '2026-12-13',
    description: 'Morning community cleanup and waste sorting along the riverfront.',
  },
  {
    id: 'evt-2',
    title: 'Saturday Community Garden Care',
    location: 'Thao Dien Green Hub',
    category: 'Community',
    status: 'UPCOMING',
    date: '2026-12-19',
    description: 'Planting herbs, composting, and maintaining raised beds with neighbors.',
  },
  {
    id: 'evt-3',
    title: 'Warm Meals & Food Pantry Drive',
    location: 'District 6 Community Center',
    category: 'Food Support',
    status: 'UPCOMING',
    date: '2026-12-22',
    description: 'Packing and distributing nutritious meals for local households.',
  },
  {
    id: 'evt-4',
    title: 'After-School English Reading Club',
    location: 'Binh Tan Youth Library',
    category: 'Education',
    status: 'COMPLETED',
    date: '2026-12-05',
    description: 'Interactive reading and vocabulary sessions with elementary students.',
  },
];

function getStatusBadgeClass(status: EventStatus) {
  if (status === 'ONGOING') return 'bg-emerald-100 text-emerald-800';
  if (status === 'UPCOMING') return 'bg-amber-100 text-amber-800';
  return 'bg-slate-200 text-slate-700';
}

export function EventsPage() {
  const [searchText, setSearchText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');

  const debouncedSearch = useDebouncedValue(searchText.trim().toLowerCase(), 250);

  const categoryOptions = useMemo(() => {
    return Array.from(new Set(MOCK_EVENTS.map((item) => item.category)));
  }, []);

  const filteredEvents = useMemo(() => {
    return MOCK_EVENTS.filter((event) => {
      const matchesCategory = selectedCategory === 'ALL' || event.category === selectedCategory;
      const matchesStatus = selectedStatus === 'ALL' || event.status === selectedStatus;
      const matchesSearch =
        !debouncedSearch ||
        event.title.toLowerCase().includes(debouncedSearch) ||
        event.location.toLowerCase().includes(debouncedSearch) ||
        event.description.toLowerCase().includes(debouncedSearch);

      return matchesCategory && matchesStatus && matchesSearch;
    });
  }, [debouncedSearch, selectedCategory, selectedStatus]);

  const hasActiveFilter =
    searchText.trim().length > 0 || selectedCategory !== 'ALL' || selectedStatus !== 'ALL';

  const handleReset = () => {
    setSearchText('');
    setSelectedCategory('ALL');
    setSelectedStatus('ALL');
  };

  const filters: FilterConfig[] = [
    {
      key: 'category',
      placeholder: 'Category',
      allLabel: 'All categories',
      value: selectedCategory,
      onChange: setSelectedCategory,
      options: categoryOptions.map((cat) => ({ label: cat, value: cat })),
    },
    {
      key: 'status',
      placeholder: 'Status',
      allLabel: 'All statuses',
      value: selectedStatus,
      onChange: setSelectedStatus,
      options: [
        { label: 'ONGOING', value: 'ONGOING' },
        { label: 'UPCOMING', value: 'UPCOMING' },
        { label: 'COMPLETED', value: 'COMPLETED' },
      ],
    },
  ];

  return (
    <section className="mx-auto max-w-6xl px-6 py-12">
      <p className="text-sm font-semibold uppercase tracking-widest text-emerald-700">
        Find your next good thing
      </p>
      <h1 className="mt-2 text-4xl font-semibold text-emerald-950">Volunteer events</h1>
      <p className="mt-2 text-stone-600">
        Search by event name, location, or filter by category and status.
      </p>

      <div className="mt-6">
        <SearchFilterBar
          searchValue={searchText}
          onSearchChange={setSearchText}
          searchPlaceholder="Search events by title, location..."
          filters={filters}
          showReset={hasActiveFilter}
          onReset={handleReset}
        />
      </div>

      {filteredEvents.length === 0 ? (
        <div className="mt-8 rounded-xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
          No matching volunteer events found.
        </div>
      ) : (
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {filteredEvents.map((event) => (
            <article
              key={event.id}
              className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-5 shadow-xs transition hover:border-emerald-300"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                    {event.category}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(event.status)}`}
                  >
                    {event.status}
                  </span>
                </div>

                <h2 className="mt-2 text-xl font-semibold text-emerald-950">{event.title}</h2>
                <p className="mt-2 text-sm text-stone-600">{event.description}</p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-3 text-xs text-stone-500">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {event.location}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {event.date}
                  </span>
                </div>

                <Link
                  to={`/events/${event.id}`}
                  className="font-semibold text-emerald-700 hover:underline"
                >
                  View details →
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
