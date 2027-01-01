export type FilterTabItem<T extends string = string> = {
  value: T;
  label: string;
  count?: number;
  tone?: 'default' | 'warning' | 'danger';
};

type FilterTabsProps<T extends string = string> = {
  items: FilterTabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  className?: string;
};

export function FilterTabs<T extends string = string>({
  items,
  value,
  onChange,
  ariaLabel = 'Filter tabs',
  className = '',
}: FilterTabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      style={{ fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif" }}
      className={`flex min-w-0 flex-wrap items-center gap-x-7 gap-y-2 border-b border-[#d7ded6] ${className}`}
    >
      {items.map((item) => {
        const isActive = item.value === value;

        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(item.value)}
            className={`-mb-px inline-flex shrink-0 cursor-pointer items-center gap-2 border-b-2 pb-2.5 pt-1 text-[14px] leading-snug font-semibold tracking-[0.04em] whitespace-nowrap uppercase text-[#3d552c] transition ${
              isActive
                ? 'border-[#3d552c] opacity-100'
                : 'border-transparent opacity-65 hover:opacity-100'
            }`}
          >
            <span>{item.label}</span>
            {typeof item.count === 'number' && (
              <span className="rounded-md border border-[#d7ded6] bg-white px-2 py-0.5 text-[12px] leading-none font-semibold text-[#3d552c] tabular-nums">
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
