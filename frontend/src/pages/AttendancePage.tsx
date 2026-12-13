import { Link } from 'react-router-dom';
import { ATTENDANCE_HERO_BANNER_IMAGE } from '@/assets/attendanceBanner';
import { AttendanceNavbar } from '@/features/attendance/components/AttendanceNavbar';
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
    stats,
    eventOptions,
    shiftOptions,
    selectedShift,
    searchText,
    setSearchText,
    filterEvent,
    setFilterEvent,
    filterDate,
    setFilterDate,
    filterShift,
    setFilterShift,
    deleteAttendance,
    markOneVolunteerCheckedInByShift,
  } = useAttendance();

  const {
    isModalOpen,
    buttonState,
    session,
    openModal,
    closeModal,
    openCheckInSession,
    simulateVolunteerCheckIn,
    simulateExpireQR,
  } = useQRCheckIn({
    selectedShift,
    onVolunteerCheckedIn: markOneVolunteerCheckedInByShift,
  });

  const hasActiveFilter =
    searchText.trim().length > 0 ||
    filterEvent !== 'ALL' ||
    Boolean(filterDate) ||
    filterShift !== 'ALL';

  const handleResetFilters = () => {
    setSearchText('');
    setFilterEvent('ALL');
    setFilterDate('');
    setFilterShift('ALL');
  };

  return (
    <div
      className="min-h-screen bg-[#e9efe8] pb-12 text-slate-900"
      style={{ fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif" }}
    >
      {/* Hero Banner + Floating Navbar */}
      <div
        className="relative h-56 w-full bg-cover bg-center"
        style={{ backgroundImage: `url(${ATTENDANCE_HERO_BANNER_IMAGE})` }}
      >
        <div className="absolute inset-0 bg-black/55" />

        <div className="relative z-10 flex h-full flex-col justify-between pb-8">
          <AttendanceNavbar />

          <div className="mx-auto max-w-4xl px-4 text-center text-white">
            <h1
              className="text-3xl font-bold tracking-[0.08em] text-white uppercase sm:text-4xl"
              style={{ fontFamily: "'Lora', Georgia, serif" }}
            >
              ATTENDANCE
            </h1>
            <p className="mt-1.5 text-sm font-normal text-slate-100 sm:text-base">
              Track real-time check -ins, mark late or absent volunteers
            </p>
          </div>
        </div>
      </div>

      {/* Main container */}
      <div className="mx-auto max-w-6xl px-6 pt-5">
        <div className="mb-5">
          <Link
            to="/"
            className="text-sm font-semibold text-slate-900 underline-offset-4 hover:underline"
          >
            ← Back to Home
          </Link>
        </div>

        {/* Filter bar: Search by name | Events | Shift | Date | Reset | QR Check in */}
        <div className="mb-6">
          <SearchFilterBar
            searchValue={searchText}
            onSearchChange={setSearchText}
            searchPlaceholder="Search by name"
            filters={[
              {
                key: 'event',
                placeholder: 'Events',
                allLabel: 'Events',
                value: filterEvent,
                onChange: (val) => {
                  setFilterEvent(val);
                  setFilterShift('ALL');
                },
                options: eventOptions.map((ev) => ({ label: ev, value: ev })),
                className: 'w-36',
              },
              {
                key: 'shift',
                placeholder: 'Shift',
                allLabel: 'Shift',
                value: filterShift,
                onChange: setFilterShift,
                options: shiftOptions.map((sh) => ({ label: sh, value: sh })),
                className: 'w-44',
              },
            ]}
            showReset={hasActiveFilter}
            onReset={handleResetFilters}
          >
            <div className="w-40">
              <Input
                type="date"
                aria-label="Date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="h-10 rounded-lg border-slate-200 bg-white text-slate-700"
              />
            </div>

            <QRCheckInButton
              buttonState={buttonState}
              allowedFromLabel={selectedShift?.allowedFromLabel}
              onClick={openModal}
            />
          </SearchFilterBar>
        </div>

        {/* 3 thẻ thống kê số lớn */}
        <div className="mx-auto mb-7 grid max-w-3xl grid-cols-1 gap-6 sm:grid-cols-3">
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

        {/* Bảng danh sách */}
        <AttendanceTable records={records} onDelete={deleteAttendance} />

        {/* Modal QR Check-in */}
        <QRCheckInModal
          isOpen={isModalOpen}
          session={session}
          onClose={closeModal}
          onOpenCheckIn={openCheckInSession}
          onSimulateCheckIn={simulateVolunteerCheckIn}
          onSimulateExpire={simulateExpireQR}
        />
      </div>
    </div>
  );
}
