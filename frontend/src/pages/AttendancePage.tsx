import { useEffect } from 'react';
import { ATTENDANCE_HERO_BANNER_IMAGE } from '@/constants/attendance';
import { Link, useSearchParams } from 'react-router-dom';
import { AttendanceNavbar } from '@/features/attendance/components/AttendanceNavbar';
import { AttendanceTable } from '@/features/attendance/components/AttendanceTable';
import { QRCheckInButton } from '@/features/attendance/components/qr/QRCheckInButton';
import { QRCheckInModal } from '@/features/attendance/components/qr/QRCheckInModal';
import { useAttendance } from '@/features/attendance/hooks/useAttendance';
import { useQRCheckIn } from '@/features/attendance/hooks/useQRCheckIn';
import { Input } from '@/shared/components/Input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/Select';

export function AttendancePage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const eventIdParam = searchParams.get('eventId');
  const initialEventId = eventIdParam ? Number(eventIdParam) : undefined;
  const initialEvent = searchParams.get('event');
  const initialDate = searchParams.get('date');
  const initialShift = searchParams.get('shift');
  const initialQuery = searchParams.get('q');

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
  } = useAttendance({ eventId: initialEventId });

  useEffect(() => {
    if (initialEvent && initialEvent !== 'ALL') {
      setFilterEvent(initialEvent);
    }
    if (initialDate) {
      setFilterDate(initialDate);
    }
    if (initialShift && initialShift !== 'ALL') {
      setFilterShift(initialShift);
    }
    if (initialQuery) {
      setSearchText(initialQuery);
    }
    // Khôi phục state từ URL query params một lần khi mount (hỗ trợ F5 giữ nguyên filter)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateQueryParam = (key: string, value: string, defaultValue = '') => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);

        if (!value || value === defaultValue) {
          next.delete(key);
        } else {
          next.set(key, value);
        }

        if (key === 'event') {
          next.delete('eventId');
        }

        return next;
      },
      { replace: true },
    );
  };

  const { isModalOpen, buttonState, session, openModal, closeModal } = useQRCheckIn({
    selectedShift,
  });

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

        {/* Filter bar */}
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <div className="min-w-[220px] flex-1">
            <Input
              type="text"
              placeholder="Search by name"
              value={searchText}
              onChange={(e) => {
                const value = e.target.value;
                setSearchText(value);
                updateQueryParam('q', value);
              }}
              className="h-10 rounded-lg border-slate-200 bg-white text-slate-800 placeholder:text-slate-400"
            />
          </div>

          <div className="w-36">
            <Select
              value={filterEvent}
              onValueChange={(val) => {
                setFilterEvent(val);
                setFilterShift('ALL');

                setSearchParams(
                  (prev) => {
                    const next = new URLSearchParams(prev);

                    if (val === 'ALL') {
                      next.delete('event');
                    } else {
                      next.set('event', val);
                    }

                    next.delete('eventId');
                    next.delete('shift');

                    return next;
                  },
                  { replace: true },
                );
              }}
            >
              <SelectTrigger className="h-10 rounded-lg border-slate-200 bg-white text-slate-700">
                <SelectValue placeholder="Events" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Events</SelectItem>
                {eventOptions.map((ev) => (
                  <SelectItem key={ev} value={ev}>
                    {ev}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="w-40">
            <Input
              type="date"
              aria-label="Date"
              value={filterDate}
              onChange={(e) => {
                const value = e.target.value;
                setFilterDate(value);
                updateQueryParam('date', value);
              }}
              className="h-10 rounded-lg border-slate-200 bg-white text-slate-700"
            />
          </div>

          <div className="w-44">
            <Select
              value={filterShift}
              onValueChange={(val) => {
                setFilterShift(val);
                updateQueryParam('shift', val, 'ALL');
              }}
            >
              <SelectTrigger className="h-10 rounded-lg border-slate-200 bg-white text-slate-700">
                <SelectValue placeholder="Shift" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Shift</SelectItem>
                {shiftOptions.map((sh) => (
                  <SelectItem key={sh} value={sh}>
                    {sh}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <QRCheckInButton
            buttonState={buttonState}
            allowedFromLabel={selectedShift?.allowedFromLabel}
            onClick={openModal}
          />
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
        <QRCheckInModal isOpen={isModalOpen} session={session} onClose={closeModal} />
      </div>
    </div>
  );
}
