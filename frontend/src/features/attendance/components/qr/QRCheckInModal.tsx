import { useEffect, useRef } from 'react';
import { CalendarDays, Clock, QrCode, X } from 'lucide-react';
import type { QRCheckInSession } from '../../attendance.types';
import { QRCheckInProgress } from './QRCheckInProgress';
import { QRCodeDisplay } from './QRCodeDisplay';
import { QRCountdown } from './QRCountdown';

interface QRCheckInModalProps {
  isOpen: boolean;
  session: QRCheckInSession | null;
  onClose: () => void;
}

function formatShiftDate(value: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(value));
}

export function QRCheckInModal({ isOpen, session, onClose }: QRCheckInModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const isVisible = Boolean(
    isOpen &&
    session &&
    session.status === 'ACTIVE' &&
    session.remainingSeconds > 0 &&
    session.qrToken &&
    session.checkInUrl,
  );

  useEffect(() => {
    if (!isVisible) return;

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }

      if (event.key === 'Tab') {
        event.preventDefault();
        closeButtonRef.current?.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;

      if (
        previousFocus instanceof HTMLElement &&
        previousFocus.isConnected &&
        !previousFocus.matches(':disabled')
      ) {
        previousFocus.focus();
      }
    };
  }, [isVisible, onClose]);

  if (!isVisible || !session) return null;

  return (
    <div
      className="coordinator-theme fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-checkin-modal-title"
    >
      <div className="max-h-[90dvh] w-full max-w-sm overflow-y-auto rounded-sm bg-card text-foreground shadow-lg">
        <header className="flex items-center justify-between bg-primary px-4 py-3 text-primary-foreground">
          <div className="flex items-center gap-2">
            <QrCode className="size-5" aria-hidden="true" />

            <h2 id="qr-checkin-modal-title" className="text-base font-semibold">
              QR Check-in
            </h2>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            aria-label="Close QR check-in"
            onClick={onClose}
            className="rounded-sm p-1 transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-primary-foreground"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </header>

        <div className="space-y-3 p-4">
          <section className="space-y-1 text-center">
            <h3 className="break-words text-lg leading-snug font-semibold text-primary">
              {session.eventName}
            </h3>

            <p className="break-words text-sm text-muted-foreground">{session.shiftName}</p>

            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 pt-1 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <CalendarDays className="size-3.5" aria-hidden="true" />
                {formatShiftDate(session.shiftDate)}
              </span>

              <span className="flex items-center gap-1">
                <Clock className="size-3.5" aria-hidden="true" />
                {session.startTime} - {session.endTime}
              </span>
            </div>
          </section>

          <QRCodeDisplay qrToken={session.qrToken} checkInUrl={session.checkInUrl} />

          <QRCountdown
            remainingSeconds={session.remainingSeconds}
            expiresAt={session.expiresAt}
            isActive
          />

          <div className="border-t border-border pt-3">
            <QRCheckInProgress
              checkedIn={session.totalCheckedIn}
              totalAssigned={session.totalAssigned}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
