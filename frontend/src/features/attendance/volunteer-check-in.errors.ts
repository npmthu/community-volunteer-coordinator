import { isApolloError } from '@apollo/client';

export type VolunteerCheckInFailure = {
  status: 'EXPIRED' | 'ALREADY_CHECKED_IN' | 'ERROR';
  message: string;
  canRetry: boolean;
};

const QR_ERRORS = {
  EXPIRED: 'The QR check-in window has expired.',
  ALREADY_CHECKED_IN: 'Attendance has already been recorded.',
  TRANSACTION_CONFLICT: 'Check-in could not be completed. Please try again.',
  NOT_OPEN: 'The QR check-in window is not open yet.',
  EVENT_UNAVAILABLE: 'QR is unavailable for this event.',
  SCHEDULE_REQUIRED: 'You are not assigned to this shift.',
  ACTIVE_VOLUNTEER_REQUIRED: 'Active volunteer required.',
  VOLUNTEER_REQUIRED: 'Volunteer role required.',
  INVALID_TOKEN: 'Invalid QR token.',
  TOKEN_NOT_FOUND: 'QR token not found.',
} as const;

export function resolveVolunteerCheckInError(error: unknown): VolunteerCheckInFailure {
  const fallback: VolunteerCheckInFailure = {
    status: 'ERROR',
    message: 'Unable to complete check-in. Please contact your coordinator.',
    canRetry: false,
  };

  if (!(error instanceof Error) || !isApolloError(error)) {
    return fallback;
  }

  const graphQLError = error.graphQLErrors[0];

  if (!graphQLError) {
    if (error.networkError) {
      return {
        status: 'ERROR',
        message: 'Unable to confirm check-in. Check your connection and try again.',
        canRetry: true,
      };
    }

    return fallback;
  }

  const { message, extensions } = graphQLError;
  const code = extensions?.code;

  if (code === 'CONFLICT') {
    switch (message) {
      case QR_ERRORS.EXPIRED:
        return {
          status: 'EXPIRED',
          message,
          canRetry: false,
        };

      case QR_ERRORS.ALREADY_CHECKED_IN:
        return {
          status: 'ALREADY_CHECKED_IN',
          message,
          canRetry: false,
        };

      case QR_ERRORS.TRANSACTION_CONFLICT:
        return {
          status: 'ERROR',
          message,
          canRetry: true,
        };

      case QR_ERRORS.NOT_OPEN:
      case QR_ERRORS.EVENT_UNAVAILABLE:
        return {
          status: 'ERROR',
          message,
          canRetry: false,
        };
    }
  }

  if (
    code === 'FORBIDDEN' &&
    (message === QR_ERRORS.SCHEDULE_REQUIRED ||
      message === QR_ERRORS.ACTIVE_VOLUNTEER_REQUIRED ||
      message === QR_ERRORS.VOLUNTEER_REQUIRED)
  ) {
    return {
      status: 'ERROR',
      message,
      canRetry: false,
    };
  }

  if (
    (code === 'BAD_USER_INPUT' && message === QR_ERRORS.INVALID_TOKEN) ||
    (code === 'NOT_FOUND' && message === QR_ERRORS.TOKEN_NOT_FOUND)
  ) {
    return {
      status: 'ERROR',
      message: 'This QR code is invalid or no longer available.',
      canRetry: false,
    };
  }

  if (code === 'UNAUTHENTICATED') {
    return {
      status: 'ERROR',
      message: 'Your session is no longer valid. Please sign in again.',
      canRetry: false,
    };
  }

  return fallback;
}
