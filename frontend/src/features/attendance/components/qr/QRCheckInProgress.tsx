interface QRCheckInProgressProps {
  checkedIn: number;
  totalAssigned: number;
}

export function QRCheckInProgress({ checkedIn, totalAssigned }: QRCheckInProgressProps) {
  const safeTotal = Math.max(1, totalAssigned);
  const percent = Math.min(100, Math.round((checkedIn / safeTotal) * 100));

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
      <div className="flex items-center justify-between text-xs font-medium text-slate-600">
        <span>Attendance Progress</span>
        <span className="font-semibold text-slate-900">
          {checkedIn} / {totalAssigned} checked in ({percent}%)
        </span>
      </div>
      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className="h-full rounded-full bg-[#3d5a36] transition-all duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
