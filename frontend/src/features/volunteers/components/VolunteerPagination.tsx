interface VolunteerPaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  isLoading?: boolean;
}

const MAX_VISIBLE_PAGES = 5;

export function VolunteerPagination({
  currentPage,
  totalPages,
  onPageChange,
  isLoading = false,
}: VolunteerPaginationProps) {
  if (totalPages <= 1) return null;

  const visibleCount = Math.min(MAX_VISIBLE_PAGES, totalPages);

  const startPage = Math.max(
    1,
    Math.min(currentPage - Math.floor(visibleCount / 2), totalPages - visibleCount + 1),
  );

  const pages = Array.from({ length: visibleCount }, (_, index) => startPage + index);

  return (
    <nav
      aria-label="Volunteer pagination"
      className="coordinator-theme mt-3 flex items-center justify-end gap-2 pr-1 text-xs text-muted-foreground"
    >
      <button
        type="button"
        aria-label="Previous page"
        disabled={isLoading || currentPage <= 1}
        onClick={() => onPageChange(currentPage - 1)}
        className="cursor-pointer px-1.5 py-1 text-muted-foreground hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
      >
        &lt;
      </button>

      {pages.map((page) => (
        <button
          key={page}
          type="button"
          aria-label={`Page ${page}`}
          aria-current={page === currentPage ? 'page' : undefined}
          disabled={isLoading}
          onClick={() => onPageChange(page)}
          className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-xs transition disabled:cursor-not-allowed ${
            page === currentPage
              ? 'bg-primary font-semibold text-primary-foreground'
              : 'text-muted-foreground hover:bg-muted'
          }`}
        >
          {page}
        </button>
      ))}

      <button
        type="button"
        aria-label="Next page"
        disabled={isLoading || currentPage >= totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        className="cursor-pointer px-1.5 py-1 text-muted-foreground hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
      >
        &gt;
      </button>
    </nav>
  );
}
