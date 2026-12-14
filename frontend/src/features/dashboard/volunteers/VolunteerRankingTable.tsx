import { ChevronLeft, ChevronRight, Search } from 'lucide-react';

import { Button } from '@/shared/components/Button';

import { formatNumber, formatPercentage } from '../utils/dashboardFormatters';

export interface RankingItem {
  rank: number;
  volunteerId: number;
  fullName: string;
  assignedShifts: number;
  attendedShifts: number;
  absentShifts: number;
  pendingShifts: number;
  participatedEvents: number;
  attendanceRate: number | null;
}

export type RankingMode = '5' | '10' | 'all';

interface VolunteerRankingTableProps {
  items: readonly RankingItem[];
  search: string;
  mode: RankingMode;
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  loading?: boolean;
  onSearchChange: (value: string) => void;
  onModeChange: (value: RankingMode) => void;
  onPageChange: (page: number) => void;
}

const columns = [
  'Rank',
  'Volunteer',
  'Assigned',
  'Attended',
  'Absent',
  'Pending',
  'Events',
  'Attendance Rate',
];

const rankColors: Record<number, { background: string; color: string }> = {
  1: {
    background: 'var(--rank-gold-soft)',
    color: 'var(--rank-gold)',
  },
  2: {
    background: 'var(--rank-silver-soft)',
    color: 'var(--rank-silver)',
  },
  3: {
    background: 'var(--rank-bronze-soft)',
    color: 'var(--rank-bronze)',
  },
};

export function VolunteerRankingTable({
  items,
  search,
  mode,
  page,
  pageSize,
  totalCount,
  totalPages,
  loading = false,
  onSearchChange,
  onModeChange,
  onPageChange,
}: VolunteerRankingTableProps) {
  const firstItem = items.length > 0 ? (page - 1) * pageSize + 1 : 0;

  const lastItem = items.length > 0 ? firstItem + items.length - 1 : 0;

  return (
    <section className="mt-5 space-y-4 border-t border-border pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-base font-semibold text-foreground">Leaderboard</h3>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <div className="relative min-w-0 flex-1 sm:w-60">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />

            <input
              type="search"
              aria-label="Search volunteers"
              placeholder="Search volunteers..."
              value={search}
              maxLength={100}
              onChange={(event) => onSearchChange(event.target.value)}
              className="h-9 w-full rounded-sm border border-input bg-card pl-9 pr-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <select
            aria-label="Ranking range"
            value={mode}
            onChange={(event) => onModeChange(event.target.value as RankingMode)}
            className="h-9 rounded-sm border border-input bg-card px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="5">Top 5</option>
            <option value="10">Top 10</option>
            <option value="all">All Volunteers</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto" aria-busy={loading}>
        <table className="w-full min-w-[850px] border-separate border-spacing-y-1 text-sm">
          <thead>
            <tr className="bg-secondary text-xs text-secondary-foreground">
              {columns.map((column, index) => (
                <th
                  key={column}
                  scope="col"
                  className={`whitespace-nowrap px-3 py-3 font-semibold ${
                    index === 0
                      ? 'rounded-l-sm text-center'
                      : index === 1
                        ? 'text-left'
                        : 'text-center'
                  } ${index === columns.length - 1 ? 'rounded-r-sm' : ''}`}
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {items.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="py-12 text-center text-sm text-muted-foreground"
                >
                  {loading
                    ? 'Loading volunteers...'
                    : search.trim()
                      ? 'No matching volunteers found'
                      : 'No volunteer participation recorded'}
                </td>
              </tr>
            ) : (
              items.map((item) => {
                const palette = rankColors[item.rank];

                return (
                  <tr
                    key={item.volunteerId}
                    className="bg-surface transition-colors hover:bg-muted"
                  >
                    <td className="rounded-l-sm px-3 py-3 text-center">
                      <span
                        className="inline-flex size-7 items-center justify-center rounded-sm text-xs font-bold tabular-nums"
                        style={{
                          backgroundColor: palette?.background ?? 'var(--secondary)',
                          color: palette?.color ?? 'var(--foreground)',
                        }}
                      >
                        {item.rank}
                      </span>
                    </td>

                    <td className="px-3 py-3 font-medium text-foreground">{item.fullName}</td>

                    <td className="px-3 py-3 text-center tabular-nums">
                      {formatNumber(item.assignedShifts)}
                    </td>

                    <td className="px-3 py-3 text-center font-semibold tabular-nums text-success">
                      {formatNumber(item.attendedShifts)}
                    </td>

                    <td
                      className={`px-3 py-3 text-center tabular-nums ${
                        item.absentShifts > 0 ? 'text-destructive' : 'text-muted-foreground'
                      }`}
                    >
                      {formatNumber(item.absentShifts)}
                    </td>

                    <td
                      className={`px-3 py-3 text-center tabular-nums ${
                        item.pendingShifts > 0 ? 'text-warning-foreground' : 'text-muted-foreground'
                      }`}
                    >
                      {formatNumber(item.pendingShifts)}
                    </td>

                    <td className="px-3 py-3 text-center tabular-nums">
                      {formatNumber(item.participatedEvents)}
                    </td>

                    <td className="rounded-r-sm px-3 py-3 text-center">
                      <span className="font-semibold tabular-nums text-foreground">
                        {formatPercentage(item.attendanceRate)}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {loading
            ? 'Updating results...'
            : totalCount === 0
              ? 'No volunteers'
              : `Showing ${firstItem}-${lastItem} of ${totalCount} volunteers`}
        </p>

        {mode === 'all' && totalPages > 0 && (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="Previous page"
              disabled={loading || page <= 1}
              onClick={() => onPageChange(page - 1)}
              className="rounded-sm"
            >
              <ChevronLeft size={16} />
            </Button>

            <span className="px-2 text-xs font-medium tabular-nums">
              {page} / {totalPages}
            </span>

            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="Next page"
              disabled={loading || page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              className="rounded-sm"
            >
              <ChevronRight size={16} />
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
