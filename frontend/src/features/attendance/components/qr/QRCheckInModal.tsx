import { Button } from '@/shared/components/Button';
import type { QRCheckInSession } from '../../attendance.types';
import { QRCheckInProgress } from './QRCheckInProgress';

interface QRCheckInModalProps {
  isOpen: boolean;
  session: QRCheckInSession | null;
  onClose: () => void;
}

export function QRCheckInModal({ isOpen, session, onClose }: QRCheckInModalProps) {
  if (!isOpen || !session) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-checkin-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-200 pb-3.5">
          <div>
            <h2 id="qr-checkin-modal-title" className="text-lg font-bold text-slate-900">
              QR Check-in
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">QR check-in session</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2.5 py-1 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            Close
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-lg bg-slate-50 p-2.5">
            <div className="text-xs text-slate-500">Event</div>
            <div className="font-semibold text-slate-800">{session.eventName}</div>
          </div>

          <div className="rounded-lg bg-slate-50 p-2.5">
            <div className="text-xs text-slate-500">Shift</div>
            <div className="font-semibold text-slate-800">{session.shiftName}</div>
          </div>

          <div className="rounded-lg bg-slate-50 p-2.5">
            <div className="text-xs text-slate-500">Date & Shift Time</div>
            <div className="font-medium text-slate-800">
              {session.shiftDate} · {session.startTime}–{session.endTime}
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 p-2.5">
            <div className="text-xs text-slate-500">Check-in Window</div>
            <div className="font-medium text-slate-800">From {session.allowedFromLabel}</div>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-center text-sm text-amber-800">
          QR check-in is currently unavailable because the Backend QR Session API has not been
          integrated yet.
        </div>

        <div className="mt-4">
          <QRCheckInProgress
            checkedIn={session.totalCheckedIn}
            totalAssigned={session.totalAssigned}
          />
        </div>

        <div className="mt-5 flex justify-end border-t border-slate-200 pt-3.5">
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
