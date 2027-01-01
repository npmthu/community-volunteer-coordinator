import { ChevronLeft, ChevronRight } from 'lucide-react';
import { SearchFilter, DropdownFilter, type FilterOption } from '@/shared/components/filter';

import { Button } from '@/shared/components/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/Table';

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
          <SearchFilter
            value={search}
            onChange={(value) => onSearchChange(value.slice(0, 100))}
            placeholder="Search volunteers..."
            ariaLabel="Search volunteers"
          />

          <DropdownFilter
            label="Ranking range"
            value={mode}
            onChange={(v) => onModeChange(v as RankingMode)}
            options={
              [
                { value: '5', label: '5' },
                { value: '10', label: '10' },
                { value: 'all', label: 'All time' },
              ] satisfies FilterOption[]
            }
          />
        </div>
      </div>

      <div aria-busy={loading}>
        <Table className="min-w-[850px] table-auto">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {columns.map((column, index) => (
                <TableHead
                  key={column}
                  scope="col"
                  className={`whitespace-nowrap px-3 py-3.5 ${
                    index === 1 ? 'text-left' : 'text-center'
                  }`}
                >
                  {column}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>

          <TableBody>
            {items.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={columns.length}
                  className="py-12 text-center text-muted-foreground"
                >
                  {loading
                    ? 'Loading volunteers...'
                    : search.trim()
                      ? 'No matching volunteers found'
                      : 'No volunteer participation recorded'}
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => {
                const palette = rankColors[item.rank];

                return (
                  <TableRow key={item.volunteerId}>
                    <TableCell className="px-3 py-3 text-center">
                      <span
                        className="inline-flex size-7 items-center justify-center rounded-sm text-xs font-bold tabular-nums"
                        style={{
                          backgroundColor: palette?.background ?? 'var(--secondary)',
                          color: palette?.color ?? 'var(--foreground)',
                        }}
                      >
                        {item.rank}
                      </span>
                    </TableCell>

                    <TableCell className="px-3 py-3 font-medium text-foreground">
                      {item.fullName}
                    </TableCell>

                    <TableCell className="px-3 py-3 text-center tabular-nums">
                      {formatNumber(item.assignedShifts)}
                    </TableCell>

                    <TableCell className="px-3 py-3 text-center font-semibold tabular-nums text-success">
                      {formatNumber(item.attendedShifts)}
                    </TableCell>

                    <TableCell
                      className={`px-3 py-3 text-center tabular-nums ${
                        item.absentShifts > 0 ? 'text-destructive' : 'text-muted-foreground'
                      }`}
                    >
                      {formatNumber(item.absentShifts)}
                    </TableCell>

                    <TableCell
                      className={`px-3 py-3 text-center tabular-nums ${
                        item.pendingShifts > 0 ? 'text-warning-foreground' : 'text-muted-foreground'
                      }`}
                    >
                      {formatNumber(item.pendingShifts)}
                    </TableCell>

                    <TableCell className="px-3 py-3 text-center tabular-nums">
                      {formatNumber(item.participatedEvents)}
                    </TableCell>

                    <TableCell className="px-3 py-3 text-center">
                      <span className="font-semibold tabular-nums text-foreground">
                        {formatPercentage(item.attendanceRate)}
                      </span>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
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
