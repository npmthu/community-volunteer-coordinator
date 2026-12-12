import { Button } from '@/shared/components/Button';
import type { QRCheckInSession } from '../../attendance.types';
import { QRCheckInProgress } from './QRCheckInProgress';
import { QRCodeDisplay } from './QRCodeDisplay';
import { QRCountdown } from './QRCountdown';

interface QRCheckInModalProps {
  isOpen: boolean;
  session: QRCheckInSession | null;
  onClose: () => void;
  onOpenCheckIn: () => void;
  onSimulateCheckIn: () => void;
  onSimulateExpire: () => void;
}

export function QRCheckInModal({
  isOpen,
  session,
  onClose,
  onOpenCheckIn,
  onSimulateCheckIn,
  onSimulateExpire,
}: QRCheckInModalProps) {
  if (!isOpen || !session) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-checkin-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 pb-3.5">
          <div>
            <h2 id="qr-checkin-modal-title" className="text-lg font-bold text-slate-900">
              QR Check-in
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Coordinator mở phiên điểm danh để Volunteer quét QR trực tiếp
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2.5 py-1 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            Close
          </button>
        </div>

        {/* Shift & Event Info */}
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

        {/* Status + Countdown */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <div className="text-xs font-medium text-slate-500">Check-in Status</div>
            <div className="mt-0.5 text-sm font-bold text-slate-900">{session.status}</div>
          </div>
          <QRCountdown
            remainingSeconds={session.remainingSeconds}
            isActive={session.status === 'ACTIVE'}
          />
        </div>

        {/* QR Area theo từng trạng thái */}
        <div className="mt-4">
          {session.status === 'NOT_OPENED' && (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center">
              <p className="text-sm text-slate-700">
                Đã đến khung giờ điểm danh nhưng phiên QR chưa được mở.
              </p>
              <Button
                type="button"
                onClick={onOpenCheckIn}
                className="mt-3 rounded-lg bg-[#3d5a36] px-5 text-white hover:bg-[#31492b]"
              >
                Open Check-in
              </Button>
            </div>
          )}

          {session.status === 'ACTIVE' && (
            <div className="space-y-3">
              <QRCodeDisplay qrToken={session.qrToken} />
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={onSimulateCheckIn}
                  className="bg-[#2e7d32] text-white hover:bg-[#256628]"
                >
                  Giả lập Volunteer check-in
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={onSimulateExpire}>
                  Giả lập hết hạn QR
                </Button>
              </div>
            </div>
          )}

          {session.status === 'EXPIRED' && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center text-sm font-medium text-red-700">
              Phiên QR check-in đã hết hạn. Không thể tạo lại QR cho ca này.
            </div>
          )}

          {session.status === 'NOT_AVAILABLE' && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-center text-sm text-amber-800">
              Chưa đến thời điểm được phép mở check-in ({session.allowedFromLabel}).
            </div>
          )}
        </div>

        {/* Progress */}
        <div className="mt-4">
          <QRCheckInProgress
            checkedIn={session.totalCheckedIn}
            totalAssigned={session.totalAssigned}
          />
        </div>

        {/* Footer */}
        <div className="mt-5 flex justify-end border-t border-slate-200 pt-3.5">
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
