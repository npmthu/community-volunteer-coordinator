import { useState } from 'react';
import {
  useGetMyVolunteersQuery,
  useGetAllVolunteersQuery,
  useGetVolunteerFilterOptionsQuery,
  type GetMyVolunteersQuery,
  type VolunteerListInput,
} from '@/generated/graphql';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';

export type VolunteerTab = 'my' | 'all';

const PAGE_SIZE = 10;

const INITIAL_FILTERS = {
  search: '',
  location: 'ALL',
  skill: 'ALL',
  status: 'ALL',
};

type VolunteerFilters = typeof INITIAL_FILTERS;
type VolunteerListPage = GetMyVolunteersQuery['myVolunteers'];

export function useVolunteerList() {
  const [activeTab, setActiveTab] = useState<VolunteerTab>('my');
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [paginationFallback, setPaginationFallback] = useState<VolunteerListPage | null>(null);

  const search = filters.search.trim();
  const debouncedSearch = useDebouncedValue(search);
  const isSearchPending = search !== debouncedSearch;

  const input: VolunteerListInput = {
    page,
    pageSize: PAGE_SIZE,
    search: debouncedSearch || undefined,
    location: filters.location === 'ALL' ? undefined : filters.location,
    skillId: filters.skill === 'ALL' ? undefined : Number(filters.skill),
    accountStatus:
      filters.status === 'ACTIVE' || filters.status === 'INACTIVE' ? filters.status : undefined,
  };

  const queryOptions = {
    variables: { input },
    fetchPolicy: 'network-only' as const,
    notifyOnNetworkStatusChange: true,
  };

  const myQuery = useGetMyVolunteersQuery({
    ...queryOptions,
    skip: activeTab !== 'my' || isSearchPending,
  });

  const allQuery = useGetAllVolunteersQuery({
    ...queryOptions,
    skip: activeTab !== 'all' || isSearchPending,
  });

  const filterQuery = useGetVolunteerFilterOptionsQuery();

  const activeQuery = activeTab === 'my' ? myQuery : allQuery;

  const listPage = activeTab === 'my' ? myQuery.data?.myVolunteers : allQuery.data?.allVolunteers;

  const isLoading = isSearchPending || activeQuery.loading;

  const retainedPage = isLoading && !activeQuery.error ? paginationFallback : null;

  const displayedPage = retainedPage ?? listPage;
  const isPageTransition = retainedPage !== null;

  if (paginationFallback && (!isLoading || activeQuery.error)) {
    setPaginationFallback(null);
  }

  const lastPage = Math.max(1, listPage?.totalPages ?? 1);

  const needsPageCorrection =
    !isLoading && !activeQuery.error && listPage?.page === page && page > lastPage;

  if (needsPageCorrection) {
    setPage(lastPage);
  }

  const tabCounts =
    listPage?.tabCounts ??
    myQuery.previousData?.myVolunteers.tabCounts ??
    allQuery.previousData?.allVolunteers.tabCounts;

  const locationOptions = (filterQuery.data?.volunteerFilterOptions.locations ?? []).map(
    (location) => ({
      label: location,
      value: location,
    }),
  );

  const skillOptions = (filterQuery.data?.volunteerFilterOptions.skills ?? []).map((skill) => ({
    label: skill.name,
    value: String(skill.id),
  }));

  const hasFilters = Object.keys(INITIAL_FILTERS).some(
    (key) =>
      filters[key as keyof VolunteerFilters] !== INITIAL_FILTERS[key as keyof VolunteerFilters],
  );

  function changeTab(tab: VolunteerTab) {
    if (tab === activeTab) return;

    setPaginationFallback(null);
    setActiveTab(tab);
    setPage(1);
  }

  function updateFilter(key: keyof VolunteerFilters, value: string) {
    setPaginationFallback(null);
    setFilters((previous) => ({ ...previous, [key]: value }));
    setPage(1);
  }

  function resetFilters() {
    setPaginationFallback(null);
    setFilters(INITIAL_FILTERS);
    setPage(1);
  }

  function changePage(nextPage: number) {
    if (
      isLoading ||
      needsPageCorrection ||
      activeQuery.error ||
      !listPage ||
      nextPage === page ||
      nextPage < 1 ||
      nextPage > lastPage
    ) {
      return;
    }

    setPaginationFallback(listPage);
    setPage(nextPage);
  }

  async function refetchList() {
    if (activeTab === 'my') {
      await myQuery.refetch();
    } else {
      await allQuery.refetch();
    }
  }

  return {
    activeTab,
    changeTab,
    filters,
    updateFilter,
    resetFilters,
    hasFilters,
    locationOptions,
    skillOptions,
    filtersError: filterQuery.error,
    filtersLoading: filterQuery.loading,
    refetchFilterOptions: filterQuery.refetch,
    items: displayedPage?.items ?? [],
    tabCounts,
    page,
    displayedPageNumber: displayedPage?.page ?? page,
    pageSize: displayedPage?.pageSize ?? PAGE_SIZE,
    totalPages: displayedPage?.totalPages ?? 0,
    changePage,
    isPageTransition,
    isLoading: isLoading || needsPageCorrection,
    error: activeQuery.error,
    refetchList,
  };
}
