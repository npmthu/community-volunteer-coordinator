import { ATTENDANCE_HERO_BANNER_IMAGE } from '@/constants/attendance';
import { Link } from 'react-router-dom';
import { AttendanceTable } from '@/features/attendance/components/AttendanceTable';
import { QRCheckInButton } from '@/features/attendance/components/qr/QRCheckInButton';
import { QRCheckInModal } from '@/features/attendance/components/qr/QRCheckInModal';
import { useAttendance } from '@/features/attendance/hooks/useAttendance';
import { useQRCheckIn } from '@/features/attendance/hooks/useQRCheckIn';
import { Input } from '@/shared/components/Input';
import { SearchFilterBar } from '@/shared/components/SearchFilterBar';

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
    buttonState,
    allowedFromLabel,
    isDisabled,
    error: qrError,
    session,
    openModal,
    closeModal,
  } = useQRCheckIn({
    selectedShift,
  });

  return (
    <div
      className="min-h-screen bg-[#e9efe8] pb-12 text-slate-900"
      style={{ fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif" }}
    >
      {/* Hero Banner */}
      <div
        className="relative h-56 w-full bg-cover bg-center"
        style={{ backgroundImage: `url(${ATTENDANCE_HERO_BANNER_IMAGE})` }}
      >
        <div className="absolute inset-0 bg-black/55" />

        <div className="relative z-10 flex h-full flex-col items-center justify-center">
          <div className="mx-auto max-w-4xl px-4 text-center text-white">
            <h1
              className="text-3xl font-bold tracking-[0.08em] text-white uppercase sm:text-4xl"
              style={{ fontFamily: "'Lora', Georgia, serif" }}
            >
              ATTENDANCE
            </h1>
            <p className="mt-1.5 text-sm font-normal text-slate-100 sm:text-base">
              Track volunteer check-ins and attendance status
            </p>
          </div>
        </div>
      </div>

      {/* Main container */}
      <div className="mx-auto max-w-6xl px-6 pt-5">
        <div className="mb-5">
          <Link
            to="/coordinator/homepage"
            className="text-sm font-semibold text-slate-900 underline-offset-4 hover:underline"
          >
            ← Back to Home
          </Link>
        </div>

        {/* Search and Filters */}
        <div className="mb-6">
          <SearchFilterBar
            searchValue={searchText}
            onSearchChange={(value) => updateFilter('q', value)}
            searchPlaceholder="Search by name"
            filters={[
              {
                key: 'event',
                placeholder: 'Events',
                allLabel: 'Events',
                value: filterEvent,
                onChange: (value) => updateFilter('eventId', value),
                options: eventOptions,
                className: 'min-w-0 w-1/6 flex-none',
              },
              {
                key: 'shift',
                placeholder: 'Shift',
                allLabel: 'Shift',
                value: filterShift,
                onChange: (value) => updateFilter('shift', value),
                options: shiftOptions,
                className: 'w-44',
              },
            ]}
            showReset={hasFilters}
            onReset={resetFilters}
            resetIconOnly
          >
            <div className="w-40">
              <Input
                type="date"
                aria-label="Date"
                value={filterDate}
                onChange={(e) => updateFilter('date', e.target.value)}
                className="h-10 rounded-lg border-slate-200 bg-white text-slate-700"
              />
            </div>

            <QRCheckInButton
              buttonState={buttonState}
              allowedFromLabel={allowedFromLabel}
              disabled={isDisabled}
              onClick={openModal}
            />
          </SearchFilterBar>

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
