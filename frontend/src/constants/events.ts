export const EVENT_STATUS_OPTIONS = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'UPCOMING', label: 'Upcoming' },
  { value: 'IN_PROGRESS', label: 'In progress' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
] as const;

export const EVENT_CREATION_STATUS_OPTIONS = EVENT_STATUS_OPTIONS.filter(
  (option) => option.value !== 'COMPLETED' && option.value !== 'CANCELLED',
);
