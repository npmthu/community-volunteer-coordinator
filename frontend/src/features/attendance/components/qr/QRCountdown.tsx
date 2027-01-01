import { Timer } from 'lucide-react';

interface QRCountdownProps {
  remainingSeconds: number;
  expiresAt: string | null;
  isActive: boolean;
}

function formatSeconds(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function formatExpiry(value: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value));
}

export function QRCountdown({ remainingSeconds, expiresAt, isActive }: QRCountdownProps) {
  return (
    <div className="flex items-center justify-between gap-3 border-l-[3px] border-primary bg-muted px-3 py-3">
      <div className="space-y-1">
        <div className="flex items-center gap-1.5 text-primary">
          <Timer className="size-4" aria-hidden="true" />

          <span className="text-sm font-medium">Time remaining</span>
        </div>

        {expiresAt && (
          <p className="text-xs text-muted-foreground">Expires at {formatExpiry(expiresAt)}</p>
        )}
      </div>

      <span
        className={`shrink-0 text-2xl font-semibold tabular-nums ${
          isActive ? 'text-success' : 'text-muted-foreground'
        }`}
      >
        {isActive ? formatSeconds(remainingSeconds) : '00:00'}
      </span>
    </div>
  );
}
