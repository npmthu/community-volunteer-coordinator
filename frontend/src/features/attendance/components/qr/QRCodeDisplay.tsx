import { QRCodeSVG } from 'qrcode.react';

interface QRCodeDisplayProps {
  qrToken: string | null;
  checkInUrl: string | null;
}

export function QRCodeDisplay({ qrToken, checkInUrl }: QRCodeDisplayProps) {
  if (!qrToken || !checkInUrl) return null;

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="max-w-full bg-white">
        <QRCodeSVG
          value={checkInUrl}
          size={190}
          level="M"
          includeMargin
          className="h-auto max-w-full"
          aria-label="Shift check-in QR code"
        />
      </div>

      <p className="text-xs text-muted-foreground">Scan to check in</p>
    </div>
  );
}
