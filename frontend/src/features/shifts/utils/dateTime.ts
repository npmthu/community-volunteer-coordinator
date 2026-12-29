/**
 * Normalize YYYY-MM-DD or a full ISO timestamp to YYYY-MM-DD.
 */
export function normalizeDate(value: string | null | undefined): string {
  if (!value) return '';

  const trimmed = value.trim();

  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    return trimmed.slice(0, 10);
  }

  const date = new Date(trimmed);

  if (Number.isNaN(date.getTime())) return '';

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

/**
 * Normalize HH:MM, HH:MM:SS or a full ISO timestamp to HH:MM.
 */
export function normalizeTime(value: string | null | undefined): string {
  if (!value) return '';

  const trimmed = value.trim();

  // Time-only values
  if (/^\d{2}:\d{2}(:\d{2})?$/.test(trimmed)) {
    return trimmed.slice(0, 5);
  }

  // Full ISO timestamps
  const isoMatch = trimmed.match(/^\d{4}-\d{2}-\d{2}T(\d{2}:\d{2})/);

  if (isoMatch) return isoMatch[1];

  return '';
}

/**
 * Format a normalized date for display.
 */
export function formatShiftDate(value: string): string {
  const normalized = normalizeDate(value);

  if (!normalized) return value;

  const date = new Date(`${normalized}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/**
 * Check whether a shift starts strictly in the future (Vietnam UTC+7).
 */
export function isShiftStartInFuture(date: string, time: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return false;

  const shiftStart = new Date(`${date}T${time}:00+07:00`);

  if (Number.isNaN(shiftStart.getTime())) return false;

  return shiftStart.getTime() > Date.now();
}
