import { useState } from 'react';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { TableCell, TableRow } from '@/shared/components/Table';
import type { AttendanceRecord, AttendanceStatus } from '../hooks/useAttendance';

interface AttendanceRowProps {
  index: number;
  record: AttendanceRecord;
  onDelete: (id: string) => void;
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

export function AttendanceRow({ index, record, onDelete }: AttendanceRowProps) {
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const status = resolveDisplayStatus(record);

  const handleConfirmDelete = () => {
    onDelete(record.id);
    setIsDeleteDialogOpen(false);
  };

  return (
    <>
      <TableRow className="border-b border-slate-200 last:border-b-0 hover:bg-slate-50/60">
        <TableCell className="py-3.5 pl-5 text-sm text-slate-700">{index + 1}</TableCell>
        <TableCell className="py-3.5 text-sm text-slate-800">{record.volunteerName}</TableCell>
        <TableCell className="py-3.5 text-sm text-slate-700">{record.volunteerEmail}</TableCell>
        <TableCell className="py-3.5">
          <span
            className={`inline-block rounded-full px-3 py-1 text-xs font-semibold tracking-wide uppercase ${getStatusPillStyle(status)}`}
          >
            {status}
          </span>
        </TableCell>
        <TableCell className="py-3.5 text-sm text-slate-700">{record.shiftName || '-'}</TableCell>
        <TableCell className="py-3.5 pr-5 text-right">
          <button
            type="button"
            onClick={() => setIsDeleteDialogOpen(true)}
            aria-label={`Delete ${record.volunteerName}`}
            title="Delete attendance record"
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

      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => setIsDeleteDialogOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Attendance Record"
        confirmLabel="Delete"
        cancelLabel="Cancel"
      >
        Are you sure you want to delete the attendance record for{' '}
        <span className="font-medium text-slate-900">{record.volunteerName}</span>? This action
        cannot be undone.
      </ConfirmDialog>
    </>
  );
}
