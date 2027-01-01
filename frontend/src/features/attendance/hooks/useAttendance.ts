import { useEffect, useMemo, useState } from 'react';
import { useApolloClient } from '@apollo/client';
import { useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '@/app/store';
import { ATTENDANCE_ROSTER_POLL_INTERVAL } from '@/constants/attendance';
import {
  GetShiftsDocument,
  useGetAttendanceRosterQuery,
  useGetAttendanceEventsQuery,
} from '@/generated/graphql';
import type { GetShiftsQuery, GetShiftsQueryVariables } from '@/generated/graphql';
import {
  ALL,
  getFilterOptions,
  rankAttendanceSearch,
  resetAttendanceParams,
  updateAttendanceParams,
} from '../attendance.filters';
import type { FilterKey } from '../attendance.filters';
import type { AttendanceRecord, AttendanceStatus, ShiftOptionItem } from '../attendance.types';

export type { AttendanceRecord, AttendanceStatus, ShiftOptionItem };

function formatTimeHHmm(isoOrTime: string): string {
  if (/^\d{2}:\d{2}/.test(isoOrTime)) return isoOrTime.slice(0, 5);
  const date = new Date(isoOrTime);
  return Number.isNaN(date.getTime()) ? isoOrTime : date.toISOString().slice(11, 16);
}

export function useAttendance() {
  const client = useApolloClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentUser = useSelector(selectCurrentUser);
  const isCoordinator = currentUser?.role === 'COORDINATOR';

  const searchText = searchParams.get('q') ?? '';
  const filterEvent = searchParams.get('eventId') ?? ALL;
  const filterDate = searchParams.get('date') ?? '';
  const filterShift = searchParams.get('shift') ?? ALL;

  const [allShifts, setAllShifts] = useState<GetShiftsQuery['shifts']>([]);
  const [shiftsLoading, setShiftsLoading] = useState(false);
  const [shiftsError, setShiftsError] = useState<string | null>(null);

  const eventsQuery = useGetAttendanceEventsQuery({
    skip: !isCoordinator,
  });

  const rosterQuery = useGetAttendanceRosterQuery({
    skip: !isCoordinator,
    fetchPolicy: 'network-only',
    pollInterval: ATTENDANCE_ROSTER_POLL_INTERVAL,
    notifyOnNetworkStatusChange: false,
  });

  const events = useMemo(
    () =>
      (eventsQuery.data?.events ?? []).filter(
        (event) =>
          isCoordinator && event.coordinatorId === currentUser?.id && event.status !== 'CANCELLED',
      ),
    [eventsQuery.data, currentUser?.id, isCoordinator],
  );

  useEffect(() => {
    let cancelled = false;

    setAllShifts([]);
    setShiftsError(null);

    if (!isCoordinator || events.length === 0) {
      setShiftsLoading(false);
      return;
    }

    setShiftsLoading(true);

    async function loadShifts() {
      try {
        const results = await Promise.all(
          events.map((event) =>
            client.query<GetShiftsQuery, GetShiftsQueryVariables>({
              query: GetShiftsDocument,
              variables: { eventId: event.id },
              fetchPolicy: 'network-only',
            }),
          ),
        );

        if (!cancelled) {
          setAllShifts(results.flatMap((result) => result.data?.shifts ?? []));
        }
      } catch (error) {
        if (!cancelled) {
          setShiftsError(error instanceof Error ? error.message : 'Failed to load shifts');
        }
      } finally {
        if (!cancelled) setShiftsLoading(false);
      }
    }

    void loadShifts();

    return () => {
      cancelled = true;
    };
  }, [client, events, isCoordinator]);

  const roster = isCoordinator ? rosterQuery.data?.attendanceRoster : undefined;

  const records = useMemo<AttendanceRecord[]>(
    () =>
      (roster ?? []).map((item) => ({
        id: `${item.volunteerId}-${item.shiftId}`,
        volunteerId: item.volunteerId,
        volunteerName: item.volunteer.fullName,
        volunteerEmail: item.volunteer.email,
        eventId: item.shift.eventId,
        eventName: item.eventTitle,
        shiftId: item.shiftId,
        shiftName: item.shift.shiftName,
        shiftDate: item.shift.shiftDate.slice(0, 10),
        status: item.status,
        checkinTime: item.checkinTime,
        hasAttendanceRecord: item.hasAttendanceRecord,
      })),
    [roster],
  );

  const shifts = useMemo(() => {
    const shiftMap = new Map<number, ShiftOptionItem>();
    const rawShifts = [...allShifts, ...(roster ?? []).map((item) => item.shift)];

    for (const shift of rawShifts) {
      if (shiftMap.has(shift.id)) continue;

      const eventName = events.find((event) => event.id === shift.eventId)?.title;
      if (!eventName) continue;

      const assigned = records.filter((record) => record.shiftId === shift.id);
      const startTime = formatTimeHHmm(shift.startTime);

      shiftMap.set(shift.id, {
        shiftId: shift.id,
        shiftName: shift.shiftName,
        eventId: shift.eventId,
        eventName,
        shiftDate: shift.shiftDate.slice(0, 10),
        startTime,
        endTime: formatTimeHHmm(shift.endTime),
        totalAssigned: assigned.length,
        totalCheckedIn: assigned.filter((record) => record.status === 'PRESENT').length,
      });
    }

    return Array.from(shiftMap.values());
  }, [roster, records, events, allShifts]);

  const filters = { filterEvent, filterDate, filterShift };
  const { eventOptions, shiftOptions, selectedShift } = getFilterOptions(events, shifts, filters);
  const hasFilters = Boolean(
    searchText || filterDate || filterEvent !== ALL || filterShift !== ALL,
  );

  function updateFilter(key: FilterKey, value: string) {
    setSearchParams(updateAttendanceParams(searchParams, key, value, shifts), { replace: true });
  }

  function resetFilters() {
    setSearchParams(resetAttendanceParams(searchParams), { replace: true });
  }

  const keyword = searchText.trim().toLowerCase();

  const filteredRecords = records.filter(
    (item) =>
      item.volunteerName.toLowerCase().includes(keyword) &&
      (filterEvent === ALL || String(item.eventId) === filterEvent) &&
      (!filterDate || item.shiftDate === filterDate) &&
      (filterShift === ALL || String(item.shiftId) === filterShift),
  );

  const stats = {
    present: filteredRecords.filter((record) => record.status === 'PRESENT').length,
    pending: filteredRecords.filter((record) => record.status === 'PENDING').length,
    absent: filteredRecords.filter((record) => record.status === 'ABSENT').length,
    total: filteredRecords.length,
  };

  return {
    records: rankAttendanceSearch(filteredRecords, searchText),
    loading: eventsQuery.loading || rosterQuery.loading || shiftsLoading,
    error: (eventsQuery.error ?? rosterQuery.error)?.message ?? shiftsError,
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
    refetch: rosterQuery.refetch,
  };
}
