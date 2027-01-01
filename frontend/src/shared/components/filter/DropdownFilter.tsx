import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/Select';

export type FilterOption = {
  value: string;
  label: string;
};

type DropdownFilterProps = {
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
};

const ALL_SENTINELS = new Set(['', 'ALL', '__all__']);

export function DropdownFilter({
  label,
  value,
  options,
  onChange,
  placeholder,
  className = '',
  disabled = false,
}: DropdownFilterProps) {
  const isDefault = ALL_SENTINELS.has(value);
  const displayLabel = placeholder ?? label;

  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger
        aria-label={label}
        className={`h-11 w-[160px] shrink-0 rounded-full border-[#c6d1c9] bg-white/[0.72] px-4 font-['Plus_Jakarta_Sans',sans-serif] text-[14px] text-[#3d552c] shadow-2xs outline-none backdrop-blur-[6px] transition focus:border-[#3d552c] focus:bg-white/[0.88] focus:ring-2 focus:ring-[#3d552c]/[0.18] ${className}`}
      >
        <span className="truncate">
          {isDefault ? displayLabel : <SelectValue placeholder={displayLabel} />}
        </span>
      </SelectTrigger>
      <SelectContent>
        {options.map((opt) => (
          <SelectItem key={opt.value} value={opt.value}>
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
