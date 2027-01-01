import { RotateCcw } from 'lucide-react';

type FilterResetProps = {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
  className?: string;
};

export function FilterReset({
  onClick,
  disabled = false,
  label = 'Clear filters',
  className = '',
}: FilterResetProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-transparent text-[#3d552c]/80 transition hover:bg-black/[0.04] hover:text-[#3d552c] disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
    >
      <RotateCcw className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}
