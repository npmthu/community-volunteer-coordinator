import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  CoordinatorQRButtonState,
  QRCheckInSession,
  ShiftOptionItem,
} from '../attendance.types';

interface UseQRCheckInParams {
  selectedShift: ShiftOptionItem | null;
  onVolunteerCheckedIn?: (shiftId: number) => void;
}

function getRemainingSecondsFromExpiresAt(expiresAt: string | null): number {
  if (!expiresAt) return 0;
  const expiresAtMs = new Date(expiresAt).getTime();
  if (Number.isNaN(expiresAtMs)) return 0;
  return Math.max(0, Math.ceil((expiresAtMs - Date.now()) / 1000));
}

function normalizeSessionWithExpiry(session: QRCheckInSession): QRCheckInSession {
  if (session.status !== 'ACTIVE') {
    return {
      ...session,
      remainingSeconds: 0,
    };
  }

  const remaining = getRemainingSecondsFromExpiresAt(session.expiresAt);
  if (remaining <= 0) {
    return {
      ...session,
      status: 'EXPIRED',
      qrToken: null,
      remainingSeconds: 0,
    };
  }

  return {
    ...session,
    remainingSeconds: remaining,
  };
}

export function useQRCheckIn({ selectedShift, onVolunteerCheckedIn }: UseQRCheckInParams) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [sessionsByShift, setSessionsByShift] = useState<Record<number, QRCheckInSession>>({});

  const currentSession = useMemo<QRCheckInSession | null>(() => {
    if (!selectedShift) return null;

    const existing = sessionsByShift[selectedShift.shiftId];
    if (existing) {
      return normalizeSessionWithExpiry(existing);
    }

    const isActiveInitially =
      selectedShift.initialStatus === 'ACTIVE' && selectedShift.initialRemainingSeconds > 0;
    const expiresAt = isActiveInitially
      ? new Date(Date.now() + selectedShift.initialRemainingSeconds * 1000).toISOString()
      : null;

    const rawSession: QRCheckInSession = {
      shiftId: selectedShift.shiftId,
      eventName: selectedShift.eventName,
      shiftName: selectedShift.shiftName,
      shiftDate: selectedShift.shiftDate,
      startTime: selectedShift.startTime,
      endTime: selectedShift.endTime,
      allowedFromLabel: selectedShift.allowedFromLabel,
      status: isActiveInitially
        ? 'ACTIVE'
        : selectedShift.initialStatus === 'ACTIVE'
          ? 'EXPIRED'
          : selectedShift.initialStatus,
      qrToken: isActiveInitially ? `SHIFT-${selectedShift.shiftId}-TOKEN-DEMO` : null,
      expiresAt,
      remainingSeconds: isActiveInitially ? selectedShift.initialRemainingSeconds : 0,
      totalAssigned: selectedShift.totalAssigned,
      totalCheckedIn: selectedShift.totalCheckedIn,
    };

    return normalizeSessionWithExpiry(rawSession);
  }, [selectedShift, sessionsByShift]);

  // Đồng bộ countdown theo mốc expiresAt thực tế mỗi giây và tự chuyển EXPIRED khi hết hạn
  useEffect(() => {
    if (!currentSession || currentSession.status !== 'ACTIVE') return;

    const syncCountdown = () => {
      setSessionsByShift((prev) => {
        const active = prev[currentSession.shiftId] ?? currentSession;
        if (active.status !== 'ACTIVE') return prev;

        const remaining = getRemainingSecondsFromExpiresAt(active.expiresAt);
        if (remaining <= 0) {
          return {
            ...prev,
            [active.shiftId]: {
              ...active,
              status: 'EXPIRED',
              qrToken: null,
              remainingSeconds: 0,
            },
          };
        }

        if (active.remainingSeconds === remaining) return prev;

        return {
          ...prev,
          [active.shiftId]: {
            ...active,
            remainingSeconds: remaining,
          },
        };
      });
    };

    syncCountdown();
    const timer = window.setInterval(syncCountdown, 1000);

    return () => window.clearInterval(timer);
  }, [currentSession]);

  const buttonState: CoordinatorQRButtonState = useMemo(() => {
    if (!selectedShift || !currentSession) return 'NOT_SELECTED';
    return currentSession.status;
  }, [selectedShift, currentSession]);

  const isButtonEnabled = buttonState === 'NOT_OPENED' || buttonState === 'ACTIVE';

  const openModal = useCallback(() => {
    if (!selectedShift || !currentSession) return;
    if (currentSession.status === 'NOT_AVAILABLE') return;

    const normalized = normalizeSessionWithExpiry(currentSession);
    setSessionsByShift((prev) => ({
      ...prev,
      [normalized.shiftId]: normalized,
    }));
    setIsModalOpen(true);
  }, [selectedShift, currentSession]);

  const closeModal = useCallback(() => {
    setIsModalOpen(false);
  }, []);

  // Chỉ tạo token khi Coordinator nhấn "Open Check-in"
  const openCheckInSession = useCallback(() => {
    if (!currentSession || currentSession.status !== 'NOT_OPENED') return;

    const durationSeconds = 15 * 60; // 15 phút demo
    const token = `COORDINET-SHIFT-${currentSession.shiftId}-${Date.now().toString(36).toUpperCase()}`;
    const expiresAt = new Date(Date.now() + durationSeconds * 1000).toISOString();

    setSessionsByShift((prev) => ({
      ...prev,
      [currentSession.shiftId]: {
        ...currentSession,
        status: 'ACTIVE',
        qrToken: token,
        expiresAt,
        remainingSeconds: durationSeconds,
      },
    }));
  }, [currentSession]);

  // Giả lập Volunteer quét QR thành công (dùng khi demo)
  const simulateVolunteerCheckIn = useCallback(() => {
    if (!currentSession || currentSession.status !== 'ACTIVE') return;
    if (currentSession.totalCheckedIn >= currentSession.totalAssigned) return;

    setSessionsByShift((prev) => {
      const base = normalizeSessionWithExpiry(prev[currentSession.shiftId] ?? currentSession);
      if (base.status !== 'ACTIVE') return prev;
      const nextCount = Math.min(base.totalAssigned, base.totalCheckedIn + 1);
      return {
        ...prev,
        [base.shiftId]: {
          ...base,
          totalCheckedIn: nextCount,
        },
      };
    });

    onVolunteerCheckedIn?.(currentSession.shiftId);
  }, [currentSession, onVolunteerCheckedIn]);

  // Giả lập QR hết hạn (dùng khi test trạng thái EXPIRED)
  const simulateExpireQR = useCallback(() => {
    if (!currentSession) return;

    setSessionsByShift((prev) => ({
      ...prev,
      [currentSession.shiftId]: {
        ...currentSession,
        status: 'EXPIRED',
        qrToken: null,
        expiresAt: null,
        remainingSeconds: 0,
      },
    }));
  }, [currentSession]);

  return {
    isModalOpen,
    buttonState,
    isButtonEnabled,
    session: currentSession,
    openModal,
    closeModal,
    openCheckInSession,
    simulateVolunteerCheckIn,
    simulateExpireQR,
  };
}
