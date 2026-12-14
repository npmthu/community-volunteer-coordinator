import { useCallback, useMemo, useState } from 'react';
import type {
  CoordinatorQRButtonState,
  QRCheckInSession,
  ShiftOptionItem,
} from '../attendance.types';

interface UseQRCheckInParams {
  selectedShift: ShiftOptionItem | null;
}

export function useQRCheckIn({ selectedShift }: UseQRCheckInParams) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  // QR Session is unavailable until the Backend provides the API.
  // Never generate a token, URL, or expiry time on the Frontend.
  const session = useMemo<QRCheckInSession | null>(() => {
    if (!selectedShift) return null;

    return {
      shiftId: selectedShift.shiftId,
      eventName: selectedShift.eventName,
      shiftName: selectedShift.shiftName,
      shiftDate: selectedShift.shiftDate,
      startTime: selectedShift.startTime,
      endTime: selectedShift.endTime,
      allowedFromLabel: selectedShift.allowedFromLabel,
      status: 'NOT_AVAILABLE',
      qrToken: null,
      checkInUrl: null,
      expiresAt: null,
      remainingSeconds: 0,
      totalAssigned: selectedShift.totalAssigned,
      totalCheckedIn: selectedShift.totalCheckedIn,
    };
  }, [selectedShift]);

  const buttonState: CoordinatorQRButtonState = selectedShift ? 'NOT_AVAILABLE' : 'NOT_SELECTED';

  const openModal = useCallback(() => {
    if (!selectedShift) return;
    setIsModalOpen(true);
  }, [selectedShift]);

  const closeModal = useCallback(() => {
    setIsModalOpen(false);
  }, []);

  // Intentionally unavailable until the Backend QR Session API exists.

  return {
    isModalOpen,
    buttonState,
    session,
    openModal,
    closeModal,
  };
}
