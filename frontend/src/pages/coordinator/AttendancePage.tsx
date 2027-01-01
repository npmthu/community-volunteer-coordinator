import {} from 'react-router-dom';
import { AttendanceTable } from '@/features/attendance/components/AttendanceTable';
import { QRCheckInModal } from '@/features/attendance/components/qr/QRCheckInModal';
import { useAttendance } from '@/features/attendance/hooks/useAttendance';
import { useQRCheckIn } from '@/features/attendance/hooks/useQRCheckIn';
import { HeroBanner } from '@/shared/components/HeroBanner';
import {
  SearchFilter,
  DropdownFilter,
  DateFilter,
  FilterReset,
  type FilterOption,
} from '@/shared/components/filter';

export function AttendancePage() {
  const {
    records,
    loading,
    error,
    stats,
    eventOptions,
    shiftOptions,
    selectedShift,
    searchText,
    filterEvent,
    filterDate,
    filterShift,
    updateFilter,
    resetFilters,
    hasFilters,
  } = useAttendance();

  const {
    isModalOpen,
    error: qrError,
    session,
    closeModal,
  } = useQRCheckIn({
    selectedShift,
  });

  return (
    <div
      className="min-h-screen bg-background pb-12 text-slate-900"
      style={{ fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif" }}
    >
      {/* Hero Banner */}
      <HeroBanner title="ATTENDANCE" subtitle="Track volunteer check-ins and attendance status" />

      {/* Main container */}
      <div className="mx-auto max-w-6xl px-6 pt-5">
        <div className="mb-5"></div>

        {/* Search and Filters */}
        <div className="mb-6">
          <div className="flex flex-wrap items-center gap-3">
            <SearchFilter
              value={searchText}
              onChange={(value) => updateFilter('q', value)}
              placeholder="Search by name"
              ariaLabel="Search by name"
            />
            <DropdownFilter
              label="Events"
              value={filterEvent}
              onChange={(value) => updateFilter('eventId', value)}
              placeholder="Events"
              options={eventOptions as FilterOption[]}
            />
            <DropdownFilter
              label="Shift"
              value={filterShift}
              onChange={(value) => updateFilter('shift', value)}
              placeholder="Shift"
              options={shiftOptions as FilterOption[]}
              className="w-44"
            />
            <DateFilter
              value={filterDate}
              onChange={(value) => updateFilter('date', value)}
              ariaLabel="Date"
            />
            {hasFilters && <FilterReset onClick={resetFilters} />}
          </div>

          {qrError && (
            <p role="alert" className="coordinator-theme mt-2 text-sm text-destructive">
              {qrError}
            </p>
          )}
        </div>

        {/* Attendance Statistics */}
        <div className="mb-7 grid grid-cols-1 gap-6 sm:grid-cols-3">
          <div className="rounded-xl bg-white px-6 py-5 text-center shadow-sm">
            <div className="text-xs font-bold tracking-wider text-[#2e7d32] uppercase">PRESENT</div>
            <div className="mt-2 text-4xl font-bold text-[#2e7d32]">{stats.present}</div>
          </div>

          <div className="rounded-xl bg-white px-6 py-5 text-center shadow-sm">
            <div className="text-xs font-bold tracking-wider text-[#d97706] uppercase">PENDING</div>
            <div className="mt-2 text-4xl font-bold text-[#d97706]">{stats.pending}</div>
          </div>

          <div className="rounded-xl bg-white px-6 py-5 text-center shadow-sm">
            <div className="text-xs font-bold tracking-wider text-[#dc2626] uppercase">ABSENT</div>
            <div className="mt-2 text-4xl font-bold text-[#dc2626]">{stats.absent}</div>
          </div>
        </div>

        {/* Attendance Table */}
        {error ? (
          <p role="alert" className="py-8 text-center text-red-600">
            {error}
          </p>
        ) : loading ? (
          <p role="status" className="py-8 text-center text-slate-500">
            Loading attendance...
          </p>
        ) : (
          <AttendanceTable records={records} />
        )}

        {/* QR Check-in Modal */}
        <QRCheckInModal isOpen={isModalOpen} session={session} onClose={closeModal} />
      </div>
    </div>
  );
}
