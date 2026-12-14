interface QRCountdownProps {
  remainingSeconds: number;
  isActive: boolean;
}

function formatSeconds(totalSec: number): string {
  const safe = Math.max(0, totalSec);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function QRCountdown({ remainingSeconds, isActive }: QRCountdownProps) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
      <div className="text-xs font-medium text-slate-500">Countdown</div>
      <div
        className={`mt-0.5 font-mono text-lg font-bold ${
          isActive ? 'text-[#2e7d32]' : 'text-slate-500'
        }`}
      >
        {isActive ? formatSeconds(remainingSeconds) : '--:--'}
      </div>
    </div>
  );
}
