import { CalendarIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/shared/components/button';
import { Calendar } from '@/shared/components/Calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/Popover';
import { cn } from '@/shared/utils/cn';

export interface DateFilterProps {
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
  placeholder?: string;
  min?: string;
  max?: string;
  className?: string;
  disabled?: boolean;
}

function parseDate(value: string): Date | undefined {
  if (!value) return undefined;
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d) return undefined;
  return new Date(y, m - 1, d);
}

function formatIsoDate(date?: Date): string {
  if (!date) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function DateFilter({
  value,
  onChange,
  ariaLabel = 'Date',
  placeholder = 'Date',
  min,
  max,
  className,
  disabled = false,
}: DateFilterProps) {
  const [open, setOpen] = useState(false);
  const selectedDate = parseDate(value);
  const minDate = min ? parseDate(min) : undefined;
  const maxDate = max ? parseDate(max) : undefined;

  return (
    <div className={cn('grid w-full sm:w-[200px]', className)}>
      <Popover open={disabled ? false : open} onOpenChange={disabled ? undefined : setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            aria-label={ariaLabel}
            style={{ fontFamily: '"Plus Jakarta Sans", sans-serif', fontSize: '14px' }}
            className={cn(
              '!h-11 !w-full !justify-start !rounded-full border !border-[#c6d1c9] !bg-white/[0.72] !px-4 !text-left !text-[14px] !font-normal !text-[#3d552c] backdrop-blur-[6px] transition-all duration-200 focus-visible:!ring-[#3d552c]/20 disabled:cursor-not-allowed disabled:opacity-70',
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4 shrink-0 !text-[#3d552c] shrink-0" />
            {selectedDate ? (
              <span className="truncate !font-normal !text-[#3d552c]">
                {formatDisplayDate(selectedDate)}
              </span>
            ) : (
              <span className="truncate !font-normal !text-[#3d552c]/80">{placeholder}</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={selectedDate}
            defaultMonth={selectedDate}
            disabled={(date) => {
              if (minDate && date < minDate) return true;
              if (maxDate && date > maxDate) return true;
              return false;
            }}
            onSelect={(date) => {
              onChange(formatIsoDate(date));
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
