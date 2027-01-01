import { CalendarIcon } from 'lucide-react';
import { useState } from 'react';
import type { DateRange } from 'react-day-picker';
import { Button } from '@/shared/components/button';
import { Calendar } from '@/shared/components/Calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/Popover';
import { cn } from '@/shared/utils/cn';

export interface DateRangeValue {
  from?: Date;
  to?: Date;
}

export interface DateRangeFilterProps {
  value?: DateRangeValue;
  onChange?: (range: DateRangeValue | undefined) => void;
  className?: string;
  disabled?: boolean;
  error?: boolean;
  placeholder?: string;
  onBlur?: () => void;
}

export function DateRangeFilter({
  value,
  onChange,
  className,
  disabled = false,
  error = false,
  placeholder = 'Date',
  onBlur,
}: DateRangeFilterProps) {
  const [open, setOpen] = useState(false);

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen && onBlur) onBlur();
  };

  const formatDate = (date: Date) =>
    date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const handleSelect = (range: DateRange | undefined) => {
    onChange?.(range ? { from: range.from, to: range.to } : undefined);
  };

  const rangeVal: DateRange | undefined = value ? { from: value.from, to: value.to } : undefined;

  return (
    <div className={cn('grid gap-2', className)}>
      <Popover
        open={disabled ? false : open}
        onOpenChange={disabled ? undefined : handleOpenChange}
      >
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            style={{ fontFamily: '"Plus Jakarta Sans", sans-serif', fontSize: '14px' }}
            className={cn(
              '!h-11 !w-full !justify-start !rounded-full border !bg-white/[0.72] !px-4 !text-left !text-[14px] !font-normal !text-[#3d552c] backdrop-blur-[6px] transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-70',
              error
                ? '!border-red-500 ring-1 ring-red-500/20 focus-visible:!border-red-500 focus-visible:!ring-red-500'
                : '!border-[#c6d1c9] focus-visible:!ring-[#3d552c]/20',
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4 shrink-0 !text-[#3d552c] shrink-0" />
            {value?.from ? (
              value.to ? (
                <span className="truncate !font-normal !text-[#3d552c]">
                  {formatDate(value.from)} - {formatDate(value.to)}
                </span>
              ) : (
                <span className="truncate !font-normal !text-[#3d552c]">
                  {formatDate(value.from)}
                </span>
              )
            ) : (
              <span className="truncate !font-normal !text-[#3d552c]/80">{placeholder}</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="range"
            defaultMonth={value?.from}
            selected={rangeVal}
            onSelect={handleSelect}
            numberOfMonths={2}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
