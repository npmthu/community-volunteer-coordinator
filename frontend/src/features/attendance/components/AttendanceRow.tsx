import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/Select';
import { TableCell, TableRow } from '@/shared/components/Table';
import type { AttendanceRecord, AttendanceStatus } from '../hooks/useAttendance';

interface AttendanceRowProps {
  index: number;
  record: AttendanceRecord;
  onUpdateStatus: (id: string, status: AttendanceStatus) => void;
  onDelete: (id: string) => void;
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

export function AttendanceRow({ index, record, onUpdateStatus, onDelete }: AttendanceRowProps) {
  return (
    <TableRow className="border-b border-slate-200 last:border-b-0 hover:bg-slate-50/60">
      <TableCell className="py-3.5 pl-5 text-sm text-slate-700">{index + 1}</TableCell>
      <TableCell className="py-3.5 text-sm text-slate-800">{record.volunteerName}</TableCell>
      <TableCell className="py-3.5 text-sm text-slate-700">{record.volunteerEmail}</TableCell>
      <TableCell className="py-3.5">
        <div className="flex items-center gap-2">
          <span
            className={`inline-block rounded-full px-3 py-1 text-xs font-semibold tracking-wide uppercase ${getStatusPillStyle(record.status)}`}
          >
            {record.status}
          </span>
          <Select
            value={record.status}
            onValueChange={(val) => onUpdateStatus(record.id, val as AttendanceStatus)}
          >
            <SelectTrigger className="h-7 w-24 border-slate-200 bg-white text-xs text-slate-600">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="PRESENT">PRESENT</SelectItem>
              <SelectItem value="PENDING">PENDING</SelectItem>
              <SelectItem value="ABSENT">ABSENT</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </TableCell>
      <TableCell className="py-3.5 text-sm text-slate-700">{record.shiftName || '-'}</TableCell>
      <TableCell className="py-3.5 pr-5 text-right">
        <button
          type="button"
          onClick={() => onDelete(record.id)}
          aria-label={`Delete ${record.volunteerName}`}
          title="Xóa bản ghi"
          className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-[#c92a2a] text-white transition hover:bg-[#a61e1e]"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
          >
            <path d="M3 6h18" />
            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
            <line x1="10" y1="11" x2="10" y2="17" />
            <line x1="14" y1="11" x2="14" y2="17" />
          </svg>
        </button>
      </TableCell>
    </TableRow>
  );
}
