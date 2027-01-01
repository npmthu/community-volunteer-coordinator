import { useState } from 'react';
import { useGetVolunteerProfileQuery } from '@/generated/graphql';
import { VolunteerProfileDialog } from '@/features/volunteers/components/VolunteerProfileDialog';
import { Plus } from 'lucide-react';
import {} from 'react-router-dom';
import { ActionButton } from '@/shared/components/button';
import { VolunteerTable } from '@/features/volunteers/components/VolunteerTable';
import { AddVolunteerDialog } from '@/features/volunteers/components/AddVolunteerDialog';
import { useVolunteerList } from '@/features/volunteers/hooks/useVolunteerList';
import { useVolunteerActions } from '@/features/volunteers/hooks/useVolunteerActions';
import { VolunteerRow } from '@/features/volunteers/components/VolunteerRow';
import { VolunteerPagination } from '@/features/volunteers/components/VolunteerPagination';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import type { VolunteerFormValues } from '@/features/volunteers/components/AddVolunteerDialog';
import type { VolunteerListFieldsFragment } from '@/generated/graphql';
import { HeroBanner } from '@/shared/components/HeroBanner';
import {
  SearchFilter,
  DropdownFilter,
  FilterReset,
  type FilterOption,
} from '@/shared/components/filter';

const VOLUNTEER_TABS = [
  { value: 'my', label: 'My Volunteers' },
  { value: 'all', label: 'All Volunteers' },
] as const;

const STATUS_OPTIONS = [
  { label: 'ACTIVE', value: 'ACTIVE' },
  { label: 'INACTIVE', value: 'INACTIVE' },
];

export function VolunteersPage() {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [selectedVolunteerId, setSelectedVolunteerId] = useState<number | null>(null);

  const profileQuery = useGetVolunteerProfileQuery({
    variables: selectedVolunteerId !== null ? { volunteerId: selectedVolunteerId } : undefined,
    skip: selectedVolunteerId === null,
    fetchPolicy: 'no-cache',
  });

  const {
    activeTab,
    changeTab,
    filters,
    updateFilter,
    resetFilters,
    hasFilters,
    locationOptions,
    skillOptions,
    filtersError,
    tabCounts,
    items,
    displayedPageNumber,
    pageSize,
    totalPages,
    changePage,
    isPageTransition,
    isLoading,
    error,
    refetchList,
  } = useVolunteerList();

  const {
    createVolunteer,
    addVolunteer,
    removeVolunteer,
    isPending,
    notice,
    reportError,
    clearNotice,
  } = useVolunteerActions();

  const [removeTarget, setRemoveTarget] = useState<Pick<
    VolunteerListFieldsFragment,
    'id' | 'fullName'
  > | null>(null);

  async function handleCreate(values: VolunteerFormValues) {
    await createVolunteer({
      fullName: values.fullName,
      email: values.email,
      phone: values.phoneNumber || undefined,
      dateOfBirth: values.dateOfBirth || undefined,
      gender: values.gender || undefined,
      location: values.location || undefined,
      skillIds: values.skillIds,
    });
  }

  async function handleAdd(id: number) {
    try {
      await addVolunteer(id);
    } catch (error) {
      reportError(error);
    }
  }

  function requestRemove(id: number) {
    const volunteer = items.find((item) => item.id === id);

    if (volunteer) {
      clearNotice();
      setRemoveTarget(volunteer);
    }
  }

  async function handleRemove() {
    if (!removeTarget) return;

    try {
      await removeVolunteer(removeTarget.id);
      setRemoveTarget(null);
    } catch (error) {
      reportError(error, true);
    }
  }

  function closeRemoveDialog() {
    if (isPending) return;

    setRemoveTarget(null);
    clearNotice();
  }

  const isDefaultSentinel = (v?: string) => !v || v === 'ALL' || v === '__all__';
  const hasActiveFilters =
    Boolean(hasFilters) &&
    Boolean(
      filters?.search?.trim() ||
      !isDefaultSentinel(filters?.location) ||
      !isDefaultSentinel(filters?.skill) ||
      !isDefaultSentinel(filters?.status),
    );

  return (
    <div
      className="coordinator-theme min-h-screen bg-background pb-12 text-slate-900"
      style={{ fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif" }}
    >
      {/* Hero Banner */}
      <HeroBanner title="VOLUNTEERS" subtitle="Manage volunteer profiles and skills" />

      {/* Main container */}
      <div className="mx-auto max-w-6xl px-6 pt-5">
        <div className="mb-5"></div>

        {/* Volunteer tabs and actions */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#C6D1C9]">
          <div className="flex items-center gap-2 sm:gap-5">
            {VOLUNTEER_TABS.map((tab) => {
              const isActive = activeTab === tab.value;

              return (
                <button
                  key={tab.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => changeTab(tab.value)}
                  className={`cursor-pointer border-b-[3px] px-3 pb-2.5 text-xs font-bold tracking-wider transition ${
                    isActive
                      ? 'border-[#3F5139] text-[#243026]'
                      : 'border-transparent text-[#5A685D] hover:text-[#243026]'
                  }`}
                >
                  {tab.label}
                  {tabCounts &&
                    ` (${
                      tab.value === 'my'
                        ? tabCounts.myVolunteersCount
                        : tabCounts.allVolunteersCount
                    })`}
                </button>
              );
            })}
          </div>

          <div className="pb-3">
            <ActionButton
              type="button"
              onClick={() => setIsAddDialogOpen(true)}
              disabled={isPending}
            >
              <Plus className="h-4 w-4" />
              Add Volunteer
            </ActionButton>
          </div>
        </div>

        {/* Search and filters */}
        <div className="mt-5 mb-6">
          <div className="flex flex-wrap items-center gap-3">
            <SearchFilter
              value={filters.search}
              onChange={(value) => updateFilter('search', value)}
              placeholder="Search by name"
              ariaLabel="Search by name"
            />
            <DropdownFilter
              label="Location"
              value={filters.location}
              onChange={(value) => updateFilter('location', value)}
              placeholder="Location"
              options={locationOptions as FilterOption[]}
            />
            <DropdownFilter
              label="Skills"
              value={filters.skill}
              onChange={(value) => updateFilter('skill', value)}
              placeholder="Skills"
              options={skillOptions as FilterOption[]}
            />
            <DropdownFilter
              label="Status"
              value={filters.status}
              onChange={(value) => updateFilter('status', value)}
              placeholder="Status"
              options={STATUS_OPTIONS as FilterOption[]}
            />
            {hasActiveFilters && <FilterReset onClick={resetFilters} />}
          </div>

          {filtersError && (
            <p role="alert" className="mt-2 text-sm text-red-600">
              Unable to load filter options. Please try again later.
            </p>
          )}
        </div>

        {notice && !(removeTarget && notice.type === 'error') && (
          <div
            role={notice.type === 'error' ? 'alert' : 'status'}
            className={`fixed right-6 bottom-6 z-50 flex max-w-sm items-start gap-3 rounded-lg border p-4 text-sm shadow-md ${
              notice.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-800'
                : notice.type === 'warning'
                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                  : 'border-green-200 bg-green-50 text-green-800'
            }`}
          >
            <p className="flex-1">{notice.message}</p>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={clearNotice}
              className="cursor-pointer text-lg leading-none"
            >
              &times;
            </button>
          </div>
        )}

        <VolunteerTable
          isLoading={isLoading}
          isPageTransition={isPageTransition}
          pageSize={pageSize}
          errorMessage={error ? 'Unable to load volunteers. Please try again.' : undefined}
          onRetry={() => {
            void refetchList().catch(() => undefined);
          }}
          emptyMessage={
            hasFilters
              ? 'No volunteers match your search or filters.'
              : activeTab === 'my'
                ? 'You have no volunteers yet.'
                : 'No volunteers to display.'
          }
        >
          {items.map((volunteer, index) => (
            <VolunteerRow
              key={volunteer.id}
              volunteer={volunteer}
              rowNumber={(displayedPageNumber - 1) * pageSize + index + 1}
              activeTab={activeTab}
              onView={setSelectedVolunteerId}
              onAdd={handleAdd}
              onRemove={requestRemove}
              isPending={isPending}
            />
          ))}
        </VolunteerTable>

        {(!isLoading || isPageTransition) && !error && (
          <VolunteerPagination
            currentPage={displayedPageNumber}
            totalPages={totalPages}
            onPageChange={changePage}
            isLoading={isLoading || isPending}
          />
        )}

        <VolunteerProfileDialog
          isOpen={selectedVolunteerId !== null}
          onClose={() => setSelectedVolunteerId(null)}
          profile={
            profileQuery.data?.volunteerProfile.id === selectedVolunteerId
              ? profileQuery.data.volunteerProfile
              : null
          }
          isLoading={profileQuery.loading}
          errorMessage={profileQuery.error?.message}
        />

        <ConfirmDialog
          isOpen={removeTarget !== null}
          onClose={closeRemoveDialog}
          onConfirm={() => {
            void handleRemove();
          }}
          title="Remove Volunteer"
          confirmLabel="Remove"
          pendingLabel="Removing..."
          isPending={isPending}
        >
          <p>Remove {removeTarget?.fullName} from My Volunteers?</p>
          <p className="mt-2">
            The volunteer's account, schedules and attendance history will not be deleted.
          </p>
          {notice?.type === 'error' && (
            <p role="alert" className="mt-2 text-red-600">
              {notice.message}
            </p>
          )}
        </ConfirmDialog>

        <AddVolunteerDialog
          isOpen={isAddDialogOpen}
          onClose={() => setIsAddDialogOpen(false)}
          onSubmit={handleCreate}
          isPending={isPending}
        />
      </div>
    </div>
  );
}
