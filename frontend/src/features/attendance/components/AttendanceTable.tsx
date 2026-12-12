import { useEffect, useMemo, useState } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/Table';
import type { AttendanceRecord, AttendanceStatus } from '../hooks/useAttendance';
import { AttendanceRow } from './AttendanceRow';

interface AttendanceTableProps {
  records: AttendanceRecord[];
  onUpdateStatus: (id: string, status: AttendanceStatus) => void;
  onDelete: (id: string) => void;
}

const PAGE_SIZE = 5;

export function AttendanceTable({ records, onUpdateStatus, onDelete }: AttendanceTableProps) {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(records.length / PAGE_SIZE));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return records.slice(start, start + PAGE_SIZE);
  }, [records, currentPage]);

  const pageNumbers = useMemo(() => {
    const maxButtons = Math.max(5, totalPages);
    return Array.from({ length: maxButtons }, (_, i) => i + 1);
  }, [totalPages]);

  return (
    <div>
      <div className="overflow-hidden rounded-xl border border-slate-300 bg-white">
        <Table>
          <TableHeader>
            <TableRow className="border-b border-slate-300 hover:bg-transparent">
              <TableHead className="py-3.5 pl-5 text-sm font-semibold text-slate-800">No</TableHead>
              <TableHead className="py-3.5 text-sm font-semibold text-slate-800">
                Volunteer
              </TableHead>
              <TableHead className="py-3.5 text-sm font-semibold text-slate-800">Email</TableHead>
              <TableHead className="py-3.5 text-sm font-semibold text-slate-800">Status</TableHead>
              <TableHead className="py-3.5 text-sm font-semibold text-slate-800">Shifts</TableHead>
              <TableHead className="py-3.5 pr-5 text-right text-sm font-semibold text-slate-800" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedRecords.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-sm text-slate-500">
                  Không tìm thấy bản ghi điểm danh phù hợp.
                </TableCell>
              </TableRow>
            ) : (
              paginatedRecords.map((record, idx) => (
                <AttendanceRow
                  key={record.id}
                  index={(currentPage - 1) * PAGE_SIZE + idx}
                  record={record}
                  onUpdateStatus={onUpdateStatus}
                  onDelete={onDelete}
                />
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Phân trang góc dưới bên phải giống Figma */}
      <div className="mt-3 flex items-center justify-end gap-2 pr-1 text-xs text-slate-600">
        <button
          type="button"
          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
          disabled={currentPage === 1}
          aria-label="Previous page"
          className="px-1.5 py-1 text-slate-600 hover:text-slate-900 disabled:opacity-40"
        >
          &lt;
        </button>

        {pageNumbers.map((page) => {
          const isActive = page === currentPage;
          const isSelectable = page <= totalPages;
          return (
            <button
              key={page}
              type="button"
              disabled={!isSelectable}
              onClick={() => isSelectable && setCurrentPage(page)}
              className={`flex h-6 w-6 items-center justify-center rounded-full text-xs transition ${
                isActive
                  ? 'bg-[#3d5a36] font-semibold text-white'
                  : isSelectable
                    ? 'text-slate-600 hover:bg-black/5'
                    : 'cursor-default text-slate-400'
              }`}
            >
              {page}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
          disabled={currentPage === totalPages}
          aria-label="Next page"
          className="px-1.5 py-1 text-slate-600 hover:text-slate-900 disabled:opacity-40"
        >
          &gt;
        </button>
      </div>
    </div>
  );
}
