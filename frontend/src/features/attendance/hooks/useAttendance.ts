import { useCallback, useMemo, useState } from 'react';
import type { AttendanceRecord, AttendanceStatus, ShiftOptionItem } from '../attendance.types';

export type { AttendanceRecord, AttendanceStatus, ShiftOptionItem };

const INITIAL_SHIFTS: ShiftOptionItem[] = [
  {
    shiftId: 101,
    shiftName: 'Morning Shift (07:30 - 11:00)',
    eventId: 1,
    eventName: 'Green Park Cleanup',
    shiftDate: '2026-12-12',
    startTime: '07:30',
    endTime: '11:00',
    allowedFromLabel: '07:00',
    initialStatus: 'NOT_OPENED',
    initialRemainingSeconds: 900,
    totalAssigned: 2,
    totalCheckedIn: 1,
  },
  {
    shiftId: 102,
    shiftName: 'Afternoon Shift (13:30 - 17:00)',
    eventId: 2,
    eventName: 'Community Kitchen',
    shiftDate: '2026-12-12',
    startTime: '13:30',
    endTime: '17:00',
    allowedFromLabel: '13:00',
    initialStatus: 'ACTIVE',
    initialRemainingSeconds: 600,
    totalAssigned: 1,
    totalCheckedIn: 0,
  },
  {
    shiftId: 103,
    shiftName: 'Evening Shift (18:00 - 21:00)',
    eventId: 1,
    eventName: 'Green Park Cleanup',
    shiftDate: '2026-12-13',
    startTime: '18:00',
    endTime: '21:00',
    allowedFromLabel: '17:30',
    initialStatus: 'NOT_AVAILABLE',
    initialRemainingSeconds: 0,
    totalAssigned: 1,
    totalCheckedIn: 0,
  },
  {
    shiftId: 104,
    shiftName: 'Early Shift (06:00 - 09:00)',
    eventId: 3,
    eventName: 'Riverbank Care',
    shiftDate: '2026-12-11',
    startTime: '06:00',
    endTime: '09:00',
    allowedFromLabel: '05:30',
    initialStatus: 'EXPIRED',
    initialRemainingSeconds: 0,
    totalAssigned: 1,
    totalCheckedIn: 0,
  },
];

const INITIAL_ATTENDANCES: AttendanceRecord[] = [
  {
    id: '1-101',
    volunteerId: 1,
    volunteerName: 'Nguyễn Minh An',
    volunteerEmail: 'an.nguyen@example.com',
    eventId: 1,
    eventName: 'Green Park Cleanup',
    shiftId: 101,
    shiftName: 'Morning Shift (07:30 - 11:00)',
    shiftDate: '2026-12-12',
    status: 'PRESENT',
    checkinTime: '2026-12-12T07:25:00.000Z',
  },
  {
    id: '2-101',
    volunteerId: 2,
    volunteerName: 'Trần Gia Bảo',
    volunteerEmail: 'bao.tran@example.com',
    eventId: 1,
    eventName: 'Green Park Cleanup',
    shiftId: 101,
    shiftName: 'Morning Shift (07:30 - 11:00)',
    shiftDate: '2026-12-12',
    status: 'PENDING',
    checkinTime: null,
  },
  {
    id: '3-102',
    volunteerId: 3,
    volunteerName: 'Lê Thu Hà',
    volunteerEmail: 'ha.le@example.com',
    eventId: 2,
    eventName: 'Community Kitchen',
    shiftId: 102,
    shiftName: 'Afternoon Shift (13:30 - 17:00)',
    shiftDate: '2026-12-12',
    status: 'PENDING',
    checkinTime: null,
  },
  {
    id: '4-103',
    volunteerId: 4,
    volunteerName: 'Phạm Quốc Huy',
    volunteerEmail: 'huy.pham@example.com',
    eventId: 1,
    eventName: 'Green Park Cleanup',
    shiftId: 103,
    shiftName: 'Evening Shift (18:00 - 21:00)',
    shiftDate: '2026-12-13',
    status: 'PENDING',
    checkinTime: null,
  },
  {
    id: '5-104',
    volunteerId: 5,
    volunteerName: 'Võ Ngọc Linh',
    volunteerEmail: 'linh.vo@example.com',
    eventId: 3,
    eventName: 'Riverbank Care',
    shiftId: 104,
    shiftName: 'Early Shift (06:00 - 09:00)',
    shiftDate: '2026-12-11',
    status: 'ABSENT',
    checkinTime: null,
  },
];

export function useAttendance() {
  const [shifts] = useState<ShiftOptionItem[]>(INITIAL_SHIFTS);
  const [records, setRecords] = useState<AttendanceRecord[]>(INITIAL_ATTENDANCES);
  const [searchText, setSearchText] = useState('');
  const [filterEvent, setFilterEvent] = useState<string>('ALL');
  const [filterDate, setFilterDate] = useState<string>('');
  const [filterShift, setFilterShift] = useState<string>('ALL');

  const eventOptions = useMemo(() => {
    return Array.from(new Set(shifts.map((s) => s.eventName)));
  }, [shifts]);

  const shiftOptions = useMemo(() => {
    const base = filterEvent === 'ALL' ? shifts : shifts.filter((s) => s.eventName === filterEvent);
    return Array.from(new Set(base.map((s) => s.shiftName)));
  }, [shifts, filterEvent]);

  // Chỉ coi là đã chọn 1 Shift cụ thể khi filterShift khác 'ALL' và khớp 1 ca
  const selectedShift = useMemo<ShiftOptionItem | null>(() => {
    if (filterShift === 'ALL') return null;
    const matched = shifts.find(
      (s) =>
        s.shiftName === filterShift &&
        (filterEvent === 'ALL' || s.eventName === filterEvent) &&
        (!filterDate || s.shiftDate === filterDate),
    );
    return matched ?? null;
  }, [shifts, filterShift, filterEvent, filterDate]);

  const filteredRecords = useMemo(() => {
    return records.filter((item) => {
      const matchesKeyword =
        item.volunteerName.toLowerCase().includes(searchText.toLowerCase()) ||
        item.volunteerEmail.toLowerCase().includes(searchText.toLowerCase());
      const matchesEvent = filterEvent === 'ALL' || item.eventName === filterEvent;
      const matchesDate = !filterDate || item.shiftDate === filterDate;
      const matchesShift = filterShift === 'ALL' || item.shiftName === filterShift;
      return matchesKeyword && matchesEvent && matchesDate && matchesShift;
    });
  }, [records, searchText, filterEvent, filterDate, filterShift]);

  const stats = useMemo(() => {
    return {
      present: records.filter((r) => r.status === 'PRESENT').length,
      pending: records.filter((r) => r.status === 'PENDING').length,
      absent: records.filter((r) => r.status === 'ABSENT').length,
      total: records.length,
    };
  }, [records]);

  const updateAttendanceStatus = useCallback((id: string, status: AttendanceStatus) => {
    setRecords((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        return {
          ...item,
          status,
          checkinTime: status === 'PRESENT' ? (item.checkinTime ?? new Date().toISOString()) : null,
        };
      }),
    );
  }, []);

  const deleteAttendance = useCallback((id: string) => {
    setRecords((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Khi giả lập Volunteer quét QR thành công ở ca hiện tại -> chuyển 1 người PENDING của ca đó thành PRESENT
  const markOneVolunteerCheckedInByShift = useCallback((shiftId: number) => {
    setRecords((prev) => {
      let updatedOne = false;
      return prev.map((item) => {
        if (!updatedOne && item.shiftId === shiftId && item.status === 'PENDING') {
          updatedOne = true;
          return {
            ...item,
            status: 'PRESENT',
            checkinTime: new Date().toISOString(),
          };
        }
        return item;
      });
    });
  }, []);

  return {
    records: filteredRecords,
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
    updateAttendanceStatus,
    deleteAttendance,
    markOneVolunteerCheckedInByShift,
  };
}
