import { EventStatus } from '@prisma/client';

const SECONDS_PER_MINUTE = 60;
const MILLISECONDS_PER_SECOND = 1000;

export const QR_VALIDITY_DURATION_MINUTES = 60;

export const QR_VALIDITY_DURATION_MS =
  QR_VALIDITY_DURATION_MINUTES * SECONDS_PER_MINUTE * MILLISECONDS_PER_SECOND;

export const QR_TOKEN_BYTES = 32;
export const QR_TOKEN_ENCODING = 'hex' as const;
export const QR_TOKEN_LENGTH = QR_TOKEN_BYTES * 2;

export const QR_ALLOWED_EVENT_STATUSES: ReadonlySet<EventStatus> = new Set([
  EventStatus.UPCOMING,
  EventStatus.IN_PROGRESS,
]);

export const QR_ERROR_MESSAGES = {
  COORDINATOR_REQUIRED: 'Coordinator role required.',
  INVALID_SHIFT_ID: 'Invalid shift ID.',
  SHIFT_NOT_FOUND: 'Shift not found.',
  EVENT_NOT_OWNED: 'You do not own this event.',
  EVENT_UNAVAILABLE: 'QR is unavailable for this event.',
  WINDOW_NOT_OPEN: 'The QR check-in window is not open yet.',
  QR_EXPIRED: 'The QR check-in window has expired.',
  INVALID_QR_STATE: 'The stored QR state is inconsistent.',
  QR_SAVE_FAILED: 'Unable to save the QR session.',
  SHIFT_START_LOCKED: 'Shift start date and time cannot be changed after QR generation.',
  VOLUNTEER_REQUIRED: 'Volunteer role required.',
  ACTIVE_VOLUNTEER_REQUIRED: 'Active volunteer required.',
  INVALID_QR_TOKEN: 'Invalid QR token.',
  QR_TOKEN_NOT_FOUND: 'QR token not found.',
  SCHEDULE_REQUIRED: 'You are not assigned to this shift.',
  ALREADY_CHECKED_IN: 'Attendance has already been recorded.',
  CHECK_IN_CONFLICT: 'Check-in could not be completed. Please try again.',
} as const;

export const QR_STATUS = {
  NOT_AVAILABLE: 'NOT_AVAILABLE',
  AVAILABLE: 'AVAILABLE',
  ACTIVE: 'ACTIVE',
  EXPIRED: 'EXPIRED',
  UNAVAILABLE: 'UNAVAILABLE',
} as const;

export type QRStatus = (typeof QR_STATUS)[keyof typeof QR_STATUS];
