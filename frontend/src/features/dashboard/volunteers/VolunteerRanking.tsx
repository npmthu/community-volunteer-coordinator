import { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';

import { Button } from '@/shared/components/Button';

import { useGetVolunteerRankingQuery } from '@/generated/graphql';

import { ChartCard } from '../components/ChartCard';

import type { DashboardDateRange } from '../utils/dashboardDates';

import { VolunteerPodium } from './VolunteerPodium';

import { VolunteerRankingTable, type RankingMode } from './VolunteerRankingTable';

interface VolunteerRankingProps {
  dateRange: DashboardDateRange;
}

export function VolunteerRanking({ dateRange }: VolunteerRankingProps) {
  return (
    <VolunteerRankingContent
      key={`${dateRange.startDate}:${dateRange.endDate}`}
      dateRange={dateRange}
    />
  );
}

function VolunteerRankingContent({ dateRange }: VolunteerRankingProps) {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [mode, setMode] = useState<RankingMode>('10');

  const [page, setPage] = useState(1);

  const pageSize = mode === '5' ? 5 : 10;

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);

    return () => window.clearTimeout(timeout);
  }, [search]);

  const { data, loading, error, refetch } = useGetVolunteerRankingQuery({
    variables: {
      input: {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        page: mode === 'all' ? page : 1,
        pageSize,
        search: mode === 'all' ? debouncedSearch : '',
      },
    },
    fetchPolicy: 'cache-and-network',
    notifyOnNetworkStatusChange: true,
  });

  const ranking = data?.volunteerRanking;

  const isSearching = search.trim() !== debouncedSearch;

  const items =
    mode === 'all'
      ? (ranking?.items ?? [])
      : (ranking?.items ?? []).filter((item) =>
          item.fullName.toLowerCase().includes(debouncedSearch.toLowerCase()),
        );

  const totalCount = mode === 'all' ? (ranking?.totalCount ?? 0) : items.length;

  function handleModeChange(value: RankingMode) {
    setMode(value);
    setPage(1);
  }

  return (
    <ChartCard
      title="Volunteer Participation Ranking"
      description="Top performing volunteers over the selected period"
    >
      {error ? (
        <div role="alert" className="flex min-h-40 flex-col items-center justify-center gap-3">
          <AlertCircle size={24} className="text-destructive" />

          <p className="text-sm text-muted-foreground">Unable to load volunteer ranking.</p>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => void refetch().catch(() => undefined)}
          >
            Retry
          </Button>
        </div>
      ) : (
        <>
          <VolunteerPodium data={ranking?.topThree ?? []} loading={loading} />

          <VolunteerRankingTable
            items={items}
            search={search}
            mode={mode}
            page={mode === 'all' ? page : 1}
            pageSize={pageSize}
            totalCount={totalCount}
            totalPages={mode === 'all' ? (ranking?.totalPages ?? 0) : totalCount > 0 ? 1 : 0}
            loading={loading || isSearching}
            onSearchChange={setSearch}
            onModeChange={handleModeChange}
            onPageChange={setPage}
          />
        </>
      )}
    </ChartCard>
  );
}
