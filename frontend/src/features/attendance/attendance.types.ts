export type AttendanceStatus = 'PENDING' | 'PRESENT' | 'ABSENT';

export type QRCheckInStatus = 'NOT_AVAILABLE' | 'NOT_OPENED' | 'ACTIVE' | 'EXPIRED';

export type CoordinatorQRButtonState = 'NOT_SELECTED' | QRCheckInStatus;

export interface ShiftOptionItem {
  shiftId: number;
  shiftName: string;
  eventId: number;
  eventName: string;
  shiftDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  allowedFromLabel: string;
  initialStatus: QRCheckInStatus;
  initialRemainingSeconds: number;
  totalAssigned: number;
  totalCheckedIn: number;
}

export interface QRCheckInSession {
  shiftId: number;
  eventName: string;
  shiftName: string;
  shiftDate: string;
  startTime: string;
  endTime: string;
  allowedFromLabel: string;
  status: QRCheckInStatus;
  qrToken: string | null;
  expiresAt: string | null;
  remainingSeconds: number;
  totalAssigned: number;
  totalCheckedIn: number;
}

export interface AttendanceRecord {
  id: string;
  volunteerId: number;
  volunteerName: string;
  volunteerEmail: string;
  eventId: number;
  eventName: string;
  shiftId: number;
  shiftName: string;
  shiftDate: string;
  status: AttendanceStatus;
  checkinTime: string | null;
}
