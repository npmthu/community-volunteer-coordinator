import { ArrowUpRight, CalendarDays, MapPin } from 'lucide-react';

import { Link } from 'react-router-dom';

import { Button, LinkButton } from '@/shared/components/button';

import { ChartCard } from '../components/ChartCard';
import { StaffingProgress } from '../components/StaffingProgress';
import { formatNumber } from '../utils/dashboardFormatters';

interface UpcomingEventItem {
  eventId: number;
  title: string;
  categoryName: string;
  location: string;
  startDate: string;
  totalShifts: number;
  totalQuota: number;
  assignedCount: number;
  staffingRate: number | null;
}

interface UpcomingEventsTableProps {
  data: readonly UpcomingEventItem[];
  loading?: boolean;
  unavailable?: boolean;
}

function formatEventDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(date);
}

export function UpcomingEventsTable({
  data,
  loading = false,
  unavailable = false,
}: UpcomingEventsTableProps) {
  return (
    <ChartCard
      title="Upcoming Events"
      description="Monitor upcoming events and staffing readiness"
      action={
        <LinkButton asChild>
          <Link to="/coordinator/events">
            View All Events
            <ArrowUpRight size={15} />
          </Link>
        </LinkButton>
      }
    >
      {data.length === 0 ? (
        <div
          role="status"
          className="flex min-h-32 flex-col items-center justify-center gap-2 text-center"
        >
          <CalendarDays size={32} className="text-muted-foreground" />

          <p className="text-sm font-medium text-foreground">
            {loading
              ? 'Loading upcoming events...'
              : unavailable
                ? 'Unable to load upcoming events'
                : 'No upcoming events'}
          </p>

          {!loading && !unavailable && (
            <p className="text-xs text-muted-foreground">Upcoming events will appear here.</p>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-separate border-spacing-y-2.5 text-left">
            <thead>
              <tr className="bg-secondary text-xs font-semibold text-secondary-foreground">
                <th scope="col" className="rounded-l-sm px-3 py-2.5">
                  Event
                </th>

                <th scope="col" className="px-3 py-2.5">
                  Start Date
                </th>

                <th scope="col" className="px-3 py-2.5">
                  Location
                </th>

                <th scope="col" className="px-3 py-2.5 text-center">
                  Shifts
                </th>

                <th scope="col" className="px-3 py-2.5">
                  Staffing
                </th>

                <th scope="col" className="rounded-r-sm px-3 py-2.5 text-center">
                  Action
                </th>
              </tr>
            </thead>

            <tbody className="[&>tr]:bg-white [&>tr]:shadow-2xs [&>tr>td:first-child]:rounded-l-full [&>tr>td:last-child]:rounded-r-full">
              {data.map((event) => (
                <tr
                  key={event.eventId}
                  className="bg-surface text-sm transition-colors hover:bg-muted"
                >
                  <td className="rounded-l-sm px-3 py-2.5">
                    <Link
                      to={`/coordinator/events/${event.eventId}`}
                      className="font-semibold text-foreground hover:text-primary hover:underline"
                    >
                      {event.title}
                    </Link>

                    <p className="mt-0.5 text-xs font-medium text-primary">{event.categoryName}</p>
                  </td>

                  <td className="whitespace-nowrap px-3 py-2.5 text-xs text-foreground">
                    {formatEventDate(event.startDate)}
                  </td>

                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <MapPin size={14} className="shrink-0" />
                      {event.location}
                    </div>
                  </td>

                  <td className="px-3 py-2.5 text-center font-medium tabular-nums">
                    {formatNumber(event.totalShifts)}
                  </td>

                  <td className="px-3 py-2.5">
                    <StaffingProgress
                      assigned={event.assignedCount}
                      required={event.totalQuota}
                      rate={event.staffingRate}
                    />
                  </td>

                  <td className="rounded-r-sm px-3 py-2.5 text-center">
                    <Button asChild variant="ghost" size="icon" className="rounded-md text-primary">
                      <Link
                        to={`/coordinator/events/${event.eventId}`}
                        aria-label={`View ${event.title}`}
                        title="View event details"
                      >
                        <ArrowUpRight size={17} />
                      </Link>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </ChartCard>
  );
}
