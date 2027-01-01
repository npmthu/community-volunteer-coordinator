import './filter.css';
import { Search, X } from 'lucide-react';

type SearchFilterProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
};

export function SearchFilter({
  value,
  onChange,
  placeholder = 'Search...',
  ariaLabel = 'Search',
  className = '',
}: SearchFilterProps) {
  return (
    <div className={`filter-search ${className}`}>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="filter-search__input"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label={`Clear ${ariaLabel.toLowerCase()}`}
          className="filter-search__clear"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
      <Search className="filter-search__icon" aria-hidden="true" />
    </div>
  );
}
