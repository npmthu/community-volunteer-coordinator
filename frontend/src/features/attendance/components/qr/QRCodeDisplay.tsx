import { QRCodeSVG } from 'qrcode.react';

interface QRCodeDisplayProps {
  qrToken: string | null;
  checkInUrl: string | null;
  expiresAt: string | null;
}

export function QRCodeDisplay({ qrToken, checkInUrl, expiresAt }: QRCodeDisplayProps) {
  if (!qrToken || !checkInUrl) return null;

  const formattedExpiry = expiresAt
    ? new Date(expiresAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;

  return (
    <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white p-4">
      <div className="rounded-xl border border-slate-100 bg-white p-2">
        <QRCodeSVG
          value={checkInUrl}
          size={176}
          level="M"
          includeMargin
          aria-label="Shift Check-in QR Code"
        />
      </div>

      {formattedExpiry && (
        <p className="mt-2 text-xs text-slate-500">
          Valid until <span className="font-semibold text-slate-700">{formattedExpiry}</span>
        </p>
      )}

      <a
        href={checkInUrl}
        target="_blank"
        rel="noreferrer"
        className="mt-2 max-w-full truncate rounded bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-700 underline-offset-2 hover:underline"
      >
        {checkInUrl}
      </a>
    </div>
  );
}
