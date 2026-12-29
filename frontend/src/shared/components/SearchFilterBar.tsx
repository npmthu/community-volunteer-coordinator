import { RotateCcw, Search, X } from 'lucide-react';
import { Input } from '@/shared/components/Input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/Select';
import { cn } from '@/shared/utils/cn';

export interface FilterOption {
  label: string;
  description?: string;
  value: string;
}

export interface FilterConfig {
  key: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
  allLabel?: string;
  className?: string;
}

interface SearchFilterBarProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  filters?: FilterConfig[];
  onReset?: () => void;
  showReset?: boolean;
  resetIconOnly?: boolean;
  className?: string;
  children?: React.ReactNode;
}

export function SearchFilterBar({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  filters = [],
  onReset,
  showReset = false,
  resetIconOnly = false,
  className,
  children,
}: SearchFilterBarProps) {
  return (
    <div className={cn('flex flex-wrap items-center gap-3', className)}>
      {/* Ô tìm kiếm có icon kính lúp và nút xóa nhanh */}
      <div className="relative min-w-[220px] flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input
          type="text"
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className="h-10 rounded-lg border-slate-200 bg-white pr-8 pl-9 text-slate-800 placeholder:text-slate-400"
        />
        {searchValue.length > 0 && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Clear search"
            className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 transition hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Các dropdown filter theo từng trang */}
      {filters.map((filter) => (
        <div key={filter.key} className={cn('w-40', filter.className)}>
          <Select value={filter.value} onValueChange={filter.onChange}>
            <SelectTrigger className="h-10 rounded-lg border-slate-200 bg-white text-slate-700">
              <SelectValue placeholder={filter.placeholder} />
            </SelectTrigger>
            <SelectContent>
              {filter.allLabel && <SelectItem value="ALL">{filter.allLabel}</SelectItem>}
              {filter.options.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.description ? (
                    <span className="flex flex-col text-left">
                      <span>{opt.label}</span>
                      <span className="text-xs text-slate-500">{opt.description}</span>
                    </span>
                  ) : (
                    opt.label
                  )}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ))}

      {/* Nút reset bộ lọc khi đang có filter/search */}
      {showReset && onReset && (
        <button
          type="button"
          onClick={onReset}
          aria-label="Reset filters"
          title="Reset filters"
          className={cn(
            resetIconOnly
              ? 'inline-flex shrink-0 items-center justify-center p-1 text-slate-400 transition hover:text-slate-700'
              : 'inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition hover:bg-slate-50',
          )}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {!resetIconOnly && <span>Reset</span>}
        </button>
      )}

      {/* Slot mở rộng (ví dụ nút QR Check-in ở AttendancePage) */}
      {children}
    </div>
  );
}
