import { TableCell, TableRow } from '@/shared/components/Table';
import type { AttendanceRecord, AttendanceStatus } from '../hooks/useAttendance';

interface AttendanceRowProps {
  index: number;
  record: AttendanceRecord;
}

function resolveDisplayStatus(record: AttendanceRecord): AttendanceStatus {
  // Đã quét QR check-in thành công -> PRESENT
  if (record.status === 'PRESENT') {
    return 'PRESENT';
  }
  // Đã kết thúc ca/sự kiện và vắng mặt -> ABSENT
  if (record.status === 'ABSENT') {
    return 'ABSENT';
  }
  // Mặc định khi sự kiện đang diễn ra mà chưa quét QR -> PENDING
  return 'PENDING';
}

function getStatusPillStyle(status: AttendanceStatus) {
  if (status === 'PRESENT') {
    return 'bg-[#dcfce7] text-[#15803d]';
  }
  if (status === 'ABSENT') {
    return 'bg-[#fee2e2] text-[#b91c1c]';
  }
  return 'bg-[#fef3c7] text-[#b45309]';
}

export function AttendanceRow({ index, record }: AttendanceRowProps) {
  const status = resolveDisplayStatus(record);

  return (
    <TableRow className="border-b border-slate-200 last:border-b-0 hover:bg-slate-50/60">
      <TableCell className="py-3.5 text-center text-sm text-slate-700">{index + 1}</TableCell>
      <TableCell className="py-3.5 text-sm text-slate-800">{record.volunteerName}</TableCell>
      <TableCell className="py-3.5 text-sm text-slate-700">{record.volunteerEmail}</TableCell>
      <TableCell className="py-3.5 text-center">
        <span
          className={`inline-block rounded-full px-3 py-1 text-xs font-semibold tracking-wide uppercase ${getStatusPillStyle(status)}`}
        >
          {status}
        </span>
      </TableCell>
      <TableCell className="py-3.5 pr-5 text-sm text-slate-700">
        {record.shiftName || '-'}
      </TableCell>
    </TableRow>
  );
}
