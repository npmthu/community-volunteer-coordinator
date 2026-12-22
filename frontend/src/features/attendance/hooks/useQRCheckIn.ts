import { useCallback, useEffect, useRef, useState } from 'react';
import { ATTENDANCE_CHECK_IN_PATH } from '@/constants/attendance';
import { useGenerateShiftQrMutation, useGetShiftQrStatusQuery } from '@/generated/graphql';
import type { GenerateShiftQrMutation, ShiftQrStatus } from '@/generated/graphql';
import type {
  CoordinatorQRButtonState,
  QRCheckInSession,
  ShiftOptionItem,
} from '../attendance.types';

interface UseQRCheckInParams {
  selectedShift: ShiftOptionItem | null;
}

type QRSessionData = GenerateShiftQrMutation['generateShiftQR'];

interface ServerClock {
  serverTime: number;
  receivedAt: number;
}

const QR_STATUS_POLL_INTERVAL = 10000;
const QR_CLOCK_INTERVAL = 1000;

const QR_STATUS_MAP: Record<ShiftQrStatus, CoordinatorQRButtonState> = {
  NOT_AVAILABLE: 'NOT_AVAILABLE',
  AVAILABLE: 'NOT_OPENED',
  ACTIVE: 'ACTIVE',
  EXPIRED: 'EXPIRED',
  UNAVAILABLE: 'NOT_SELECTED',
};

function formatOpeningTime(value: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value));
}

function buildCheckInUrl(token: string): string {
  const url = new URL(ATTENDANCE_CHECK_IN_PATH, window.location.origin);
  url.searchParams.set('token', token);
  return url.toString();
}

export function useQRCheckIn({ selectedShift }: UseQRCheckInParams) {
  const shiftId = selectedShift?.shiftId;
  const requestId = useRef(0);
  const pendingRequest = useRef(false);

  const [activeSession, setActiveSession] = useState<QRSessionData | null>(null);
  const [modalShiftId, setModalShiftId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [serverClock, setServerClock] = useState<ServerClock | null>(null);
  const [tick, setTick] = useState(() => performance.now());

  const statusQuery = useGetShiftQrStatusQuery({
    variables: { shiftId: shiftId ?? 0 },
    skip: shiftId === undefined,
    fetchPolicy: 'no-cache',
    pollInterval: QR_STATUS_POLL_INTERVAL,
    notifyOnNetworkStatusChange: false,
  });

  const [generateQR] = useGenerateShiftQrMutation({
    fetchPolicy: 'no-cache',
  });

  const qrState =
    statusQuery.data?.shiftQRStatus.shiftId === shiftId
      ? statusQuery.data?.shiftQRStatus
      : undefined;

  useEffect(() => {
    requestId.current += 1;
    pendingRequest.current = false;
    setActiveSession(null);
    setModalShiftId(null);
    setError(null);
    setIsGenerating(false);
    setServerClock(null);

    return () => {
      requestId.current += 1;
      pendingRequest.current = false;
    };
  }, [shiftId]);

  useEffect(() => {
    if (!qrState) return;

    const receivedAt = performance.now();
    const serverTime = Date.parse(qrState.serverTime);

    setServerClock((previous) =>
      previous && previous.serverTime > serverTime ? previous : { serverTime, receivedAt },
    );
    setTick(receivedAt);
  }, [qrState]);

  useEffect(() => {
    if (shiftId === undefined) return;

    const timer = window.setInterval(() => {
      setTick(performance.now());
    }, QR_CLOCK_INTERVAL);

    return () => window.clearInterval(timer);
  }, [shiftId]);

  const now = serverClock
    ? serverClock.serverTime + Math.max(0, tick - serverClock.receivedAt)
    : null;

  const isExpired = qrState !== undefined && now !== null && now >= Date.parse(qrState.expiresAt);

  const buttonState: CoordinatorQRButtonState =
    !qrState || statusQuery.error || qrState.status === 'UNAVAILABLE'
      ? 'NOT_SELECTED'
      : isExpired
        ? 'EXPIRED'
        : QR_STATUS_MAP[qrState.status];

  const allowedFromLabel =
    qrState && qrState.status !== 'UNAVAILABLE' ? formatOpeningTime(qrState.opensAt) : undefined;

  const isDisabled =
    statusQuery.loading ||
    Boolean(statusQuery.error) ||
    isGenerating ||
    !qrState ||
    qrState.status === 'UNAVAILABLE';

  const currentSession = activeSession?.shiftId === shiftId ? activeSession : null;

  const remainingSeconds =
    currentSession && now !== null
      ? Math.max(0, Math.ceil((Date.parse(currentSession.expiresAt) - now) / 1000))
      : 0;

  const canDisplayQR =
    currentSession !== null &&
    qrState?.status === 'ACTIVE' &&
    !isExpired &&
    remainingSeconds > 0 &&
    !statusQuery.error;

  const session: QRCheckInSession | null =
    selectedShift && currentSession && canDisplayQR
      ? {
          ...selectedShift,
          allowedFromLabel: formatOpeningTime(currentSession.opensAt),
          status: 'ACTIVE',
          qrToken: currentSession.token,
          checkInUrl: buildCheckInUrl(currentSession.token),
          opensAt: currentSession.opensAt,
          expiresAt: currentSession.expiresAt,
          remainingSeconds,
        }
      : null;

  async function openModal() {
    if (
      shiftId === undefined ||
      isDisabled ||
      pendingRequest.current ||
      (buttonState !== 'NOT_OPENED' && buttonState !== 'ACTIVE')
    ) {
      return;
    }

    const currentRequest = ++requestId.current;
    pendingRequest.current = true;
    setIsGenerating(true);
    setError(null);

    try {
      const result = await generateQR({ variables: { shiftId } });
      const generated = result.data?.generateShiftQR;

      if (currentRequest !== requestId.current) return;

      if (!generated || generated.shiftId !== shiftId) {
        throw new Error('Invalid QR session response.');
      }

      const refreshed = await statusQuery.refetch();

      if (currentRequest !== requestId.current) return;

      if (
        refreshed.data?.shiftQRStatus.shiftId !== shiftId ||
        refreshed.data.shiftQRStatus.status !== 'ACTIVE'
      ) {
        throw new Error('QR check-in is no longer active.');
      }

      const receivedAt = performance.now();
      const serverTime = Date.parse(refreshed.data.shiftQRStatus.serverTime);

      setServerClock({ serverTime, receivedAt });
      setTick(receivedAt);
      setActiveSession(generated);
      setModalShiftId(shiftId);
    } catch (cause) {
      if (currentRequest !== requestId.current) return;

      setError(cause instanceof Error ? cause.message : 'Unable to open QR check-in.');
    } finally {
      if (currentRequest === requestId.current) {
        pendingRequest.current = false;
        setIsGenerating(false);
      }
    }
  }

  const closeModal = useCallback(() => {
    requestId.current += 1;
    pendingRequest.current = false;
    setModalShiftId(null);
    setIsGenerating(false);
    setActiveSession(null);
  }, []);

  useEffect(() => {
    if (modalShiftId !== null && !canDisplayQR) {
      closeModal();
    }
  }, [modalShiftId, canDisplayQR, closeModal]);

  return {
    isModalOpen: shiftId !== undefined && modalShiftId === shiftId && canDisplayQR,
    buttonState,
    allowedFromLabel,
    isDisabled,
    error: error ?? statusQuery.error?.message ?? null,
    session,
    openModal,
    closeModal,
  };
}
