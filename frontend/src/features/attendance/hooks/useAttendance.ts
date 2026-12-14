import { useCallback, useEffect, useMemo, useState } from 'react';
import { gql, useApolloClient, useMutation, useQuery } from '@apollo/client';
import type { AttendanceRecord, AttendanceStatus, ShiftOptionItem } from '../attendance.types';

export type { AttendanceRecord, AttendanceStatus, ShiftOptionItem };

const GET_SHIFTS_BY_EVENT = gql`
  query AttendanceShiftsByEvent($eventId: Int!) {
    shifts(eventId: $eventId) {
      id
      eventId
      shiftName
      shiftDate
      startTime
      endTime
      quota
      signedUpCount
    }
  }
`;

const GET_ATTENDANCES = gql`
  query AttendanceRecords($shiftId: Int, $volunteerId: Int, $status: AttendanceStatus) {
    attendances(shiftId: $shiftId, volunteerId: $volunteerId, status: $status) {
      volunteerId
      shiftId
      checkinTime
      status
      volunteer {
        id
        email
        fullName
        role
      }
      shift {
        id
        eventId
        shiftName
        shiftDate
        startTime
        endTime
        quota
      }
    }
  }
`;

const UPDATE_ATTENDANCE = gql`
  mutation UpdateAttendanceRecord(
    $volunteerId: Int!
    $shiftId: Int!
    $input: UpdateAttendanceInput!
  ) {
    updateAttendance(volunteerId: $volunteerId, shiftId: $shiftId, input: $input) {
      volunteerId
      shiftId
      checkinTime
      status
      volunteer {
        id
        email
        fullName
        role
      }
      shift {
        id
        eventId
        shiftName
        shiftDate
        startTime
        endTime
        quota
      }
    }
  }
`;

const DELETE_ATTENDANCE = gql`
  mutation DeleteAttendanceRecord($volunteerId: Int!, $shiftId: Int!) {
    deleteAttendance(volunteerId: $volunteerId, shiftId: $shiftId)
  }
`;

interface RawShift {
  id: number;
  eventId: number;
  shiftName: string;
  shiftDate: string;
  startTime: string;
  endTime: string;
  quota: number;
  signedUpCount?: number;
}

interface RawAttendance {
  volunteerId: number;
  shiftId: number;
  checkinTime: string | null;
  status: AttendanceStatus;
  volunteer?: {
    id: number;
    email: string;
    fullName: string;
    role: string;
  } | null;
  shift?: {
    id: number;
    eventId: number;
    shiftName: string;
    shiftDate: string;
    startTime: string;
    endTime: string;
    quota: number;
  } | null;
}

interface UseAttendanceOptions {
  eventId?: number;
}

function formatTimeHHmm(isoOrTime: string): string {
  if (/^\d{2}:\d{2}/.test(isoOrTime)) return isoOrTime.slice(0, 5);
  const date = new Date(isoOrTime);
  if (Number.isNaN(date.getTime())) return isoOrTime;
  return date.toISOString().slice(11, 16);
}

function minus30Minutes(hhmm: string): string {
  const match = /^(\d{2}):(\d{2})$/.exec(hhmm);
  if (!match) return hhmm;
  const totalMinutes = Number(match[1]) * 60 + Number(match[2]) - 30;
  const wrapped = ((totalMinutes % (24 * 60)) + 24 * 60) % (24 * 60);
  const h = String(Math.floor(wrapped / 60)).padStart(2, '0');
  const m = String(wrapped % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export function useAttendance(options?: UseAttendanceOptions) {
  const eventId = options?.eventId;
  const client = useApolloClient();

  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [shifts, setShifts] = useState<ShiftOptionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchText, setSearchText] = useState('');
  const [filterEvent, setFilterEvent] = useState<string>(eventId ? String(eventId) : 'ALL');
  const [filterDate, setFilterDate] = useState<string>('');
  const [filterShift, setFilterShift] = useState<string>('ALL');

  useEffect(() => {
    setFilterEvent(eventId ? String(eventId) : 'ALL');
    setFilterShift('ALL');
  }, [eventId]);

  const { data: shiftsData } = useQuery<{ shifts: RawShift[] }>(GET_SHIFTS_BY_EVENT, {
    variables: { eventId: eventId as number },
    skip: !eventId,
    fetchPolicy: 'network-only',
  });

  const { data: baseAttendanceData, refetch: refetchBaseAttendances } = useQuery<{
    attendances: RawAttendance[];
  }>(GET_ATTENDANCES, {
    skip: Boolean(eventId),
    fetchPolicy: 'network-only',
  });

  const [mutateUpdateAttendance] = useMutation(UPDATE_ATTENDANCE);
  const [mutateDeleteAttendance] = useMutation(DELETE_ATTENDANCE);

  const loadAttendanceData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      let rawRecords: RawAttendance[] = [];
      let rawShifts: RawShift[] = shiftsData?.shifts ?? [];

      if (eventId) {
        if (rawShifts.length === 0) {
          const shiftRes = await client.query<{ shifts: RawShift[] }>({
            query: GET_SHIFTS_BY_EVENT,
            variables: { eventId },
            fetchPolicy: 'network-only',
          });
          rawShifts = shiftRes.data?.shifts ?? [];
        }

        const shiftResponses = await Promise.all(
          rawShifts.map((sh) =>
            client.query<{ attendances: RawAttendance[] }>({
              query: GET_ATTENDANCES,
              variables: { shiftId: sh.id },
              fetchPolicy: 'network-only',
            }),
          ),
        );

        rawRecords = shiftResponses.flatMap((res) => res.data?.attendances ?? []);
      } else {
        const res = await refetchBaseAttendances();
        rawRecords = res.data?.attendances ?? baseAttendanceData?.attendances ?? [];
      }

      const mappedRecords: AttendanceRecord[] = rawRecords.map((item) => {
        const matchedShift = rawShifts.find((s) => s.id === item.shiftId);
        const resolvedEventId = item.shift?.eventId ?? matchedShift?.eventId ?? eventId ?? 0;
        const resolvedShiftName = item.shift?.shiftName ?? matchedShift?.shiftName ?? '';
        const resolvedShiftDate = item.shift?.shiftDate ?? matchedShift?.shiftDate ?? '';

        return {
          id: `${item.volunteerId}-${item.shiftId}`,
          volunteerId: item.volunteerId,
          volunteerName: item.volunteer?.fullName ?? `Volunteer #${item.volunteerId}`,
          volunteerEmail: item.volunteer?.email ?? '',
          eventId: resolvedEventId,
          eventName: resolvedEventId ? `Event #${resolvedEventId}` : 'General',
          shiftId: item.shiftId,
          shiftName: resolvedShiftName,
          shiftDate: resolvedShiftDate,
          status: item.status,
          checkinTime: item.checkinTime,
        };
      });

      setRecords(mappedRecords);

      // Xây dựng danh sách ca từ shifts của event (nếu có eventId) hoặc tổng hợp từ records
      const shiftMap = new Map<number, ShiftOptionItem>();

      for (const sh of rawShifts) {
        const startHHmm = formatTimeHHmm(sh.startTime);
        const endHHmm = formatTimeHHmm(sh.endTime);
        const shiftRecords = mappedRecords.filter((r) => r.shiftId === sh.id);
        const checkedInCount = shiftRecords.filter((r) => r.status === 'PRESENT').length;

        shiftMap.set(sh.id, {
          shiftId: sh.id,
          shiftName: sh.shiftName,
          eventId: sh.eventId,
          eventName: `Event #${sh.eventId}`,
          shiftDate: sh.shiftDate,
          startTime: startHHmm,
          endTime: endHHmm,
          allowedFromLabel: minus30Minutes(startHHmm),
          totalAssigned: Math.max(sh.signedUpCount ?? 0, shiftRecords.length),
          totalCheckedIn: checkedInCount,
        });
      }

      for (const rec of mappedRecords) {
        if (!shiftMap.has(rec.shiftId)) {
          const shiftRecords = mappedRecords.filter((r) => r.shiftId === rec.shiftId);
          shiftMap.set(rec.shiftId, {
            shiftId: rec.shiftId,
            shiftName: rec.shiftName || `Shift #${rec.shiftId}`,
            eventId: rec.eventId,
            eventName: rec.eventName,
            shiftDate: rec.shiftDate,
            startTime: '00:00',
            endTime: '23:59',
            allowedFromLabel: '00:00',
            totalAssigned: shiftRecords.length,
            totalCheckedIn: shiftRecords.filter((r) => r.status === 'PRESENT').length,
          });
        }
      }

      setShifts(Array.from(shiftMap.values()));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load attendance records');
    } finally {
      setLoading(false);
    }
  }, [client, eventId, shiftsData, baseAttendanceData, refetchBaseAttendances]);

  useEffect(() => {
    void loadAttendanceData();
  }, [loadAttendanceData]);

  const eventOptions = useMemo(() => {
    return Array.from(new Set(shifts.map((s) => s.eventName)));
  }, [shifts]);

  const shiftOptions = useMemo(() => {
    const base = filterEvent === 'ALL' ? shifts : shifts.filter((s) => s.eventName === filterEvent);
    return Array.from(new Set(base.map((s) => s.shiftName)));
  }, [shifts, filterEvent]);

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
      const matchesEventId = !eventId || item.eventId === eventId;
      const matchesKeyword =
        item.volunteerName.toLowerCase().includes(searchText.toLowerCase()) ||
        item.volunteerEmail.toLowerCase().includes(searchText.toLowerCase());
      const matchesEvent =
        filterEvent === 'ALL' ||
        item.eventName === filterEvent ||
        String(item.eventId) === filterEvent;
      const matchesDate = !filterDate || item.shiftDate === filterDate;
      const matchesShift = filterShift === 'ALL' || item.shiftName === filterShift;
      return matchesEventId && matchesKeyword && matchesEvent && matchesDate && matchesShift;
    });
  }, [records, eventId, searchText, filterEvent, filterDate, filterShift]);

  const stats = useMemo(() => {
    return {
      present: filteredRecords.filter((r) => r.status === 'PRESENT').length,
      pending: filteredRecords.filter((r) => r.status === 'PENDING').length,
      absent: filteredRecords.filter((r) => r.status === 'ABSENT').length,
      total: filteredRecords.length,
    };
  }, [filteredRecords]);

  const updateAttendanceStatus = useCallback(
    async (id: string, status: AttendanceStatus) => {
      const target = records.find((r) => r.id === id);
      if (!target) return;

      await mutateUpdateAttendance({
        variables: {
          volunteerId: target.volunteerId,
          shiftId: target.shiftId,
          input: {
            status,
            checkinTime:
              status === 'PRESENT' ? (target.checkinTime ?? new Date().toISOString()) : null,
          },
        },
      });

      await loadAttendanceData();
    },
    [records, mutateUpdateAttendance, loadAttendanceData],
  );

  const deleteAttendance = useCallback(
    async (id: string) => {
      const target = records.find((r) => r.id === id);
      if (!target) return;

      await mutateDeleteAttendance({
        variables: {
          volunteerId: target.volunteerId,
          shiftId: target.shiftId,
        },
      });

      setRecords((prev) => prev.filter((item) => item.id !== id));
    },
    [records, mutateDeleteAttendance],
  );

  return {
    records: filteredRecords,
    loading,
    error,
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
    refetch: loadAttendanceData,
  };
}
