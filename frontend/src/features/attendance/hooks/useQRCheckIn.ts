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

export function useQRCheckIn({ selectedShift, onVolunteerCheckedIn }: UseQRCheckInParams) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [sessionsByShift, setSessionsByShift] = useState<Record<number, QRCheckInSession>>({});

  const currentSession = useMemo<QRCheckInSession | null>(() => {
    if (!selectedShift) return null;

    const existing = sessionsByShift[selectedShift.shiftId];
    if (existing) return existing;

    return {
      shiftId: selectedShift.shiftId,
      eventName: selectedShift.eventName,
      shiftName: selectedShift.shiftName,
      shiftDate: selectedShift.shiftDate,
      startTime: selectedShift.startTime,
      endTime: selectedShift.endTime,
      allowedFromLabel: selectedShift.allowedFromLabel,
      status: selectedShift.initialStatus,
      qrToken:
        selectedShift.initialStatus === 'ACTIVE'
          ? `SHIFT-${selectedShift.shiftId}-TOKEN-DEMO`
          : null,
      expiresAt:
        selectedShift.initialStatus === 'ACTIVE'
          ? new Date(Date.now() + selectedShift.initialRemainingSeconds * 1000).toISOString()
          : null,
      remainingSeconds:
        selectedShift.initialStatus === 'ACTIVE' ? selectedShift.initialRemainingSeconds : 0,
      totalAssigned: selectedShift.totalAssigned,
      totalCheckedIn: selectedShift.totalCheckedIn,
    };
  }, [selectedShift, sessionsByShift]);

  // Đếm ngược mỗi giây khi phiên đang ACTIVE
  useEffect(() => {
    if (!currentSession || currentSession.status !== 'ACTIVE') return;

    const timer = window.setInterval(() => {
      setSessionsByShift((prev) => {
        const active = prev[currentSession.shiftId] ?? currentSession;
        if (active.status !== 'ACTIVE') return prev;

        if (active.remainingSeconds <= 1) {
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

        return {
          ...prev,
          [active.shiftId]: {
            ...active,
            remainingSeconds: active.remainingSeconds - 1,
          },
        };
      });
    }, 1000);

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

    setSessionsByShift((prev) => {
      if (prev[currentSession.shiftId]) return prev;
      return {
        ...prev,
        [currentSession.shiftId]: currentSession,
      };
    });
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
      const base = prev[currentSession.shiftId] ?? currentSession;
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
