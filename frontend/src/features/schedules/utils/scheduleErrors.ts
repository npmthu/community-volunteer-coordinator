import { scheduleError } from '../scheduleError';

interface GraphQLErrorItem {
  message?: string;
  extensions?: {
    code?: string;
    reason?: string;
  };
}

export function getScheduleErrorMessage(
  error: unknown,
  fallback = 'Schedule action failed.',
): string {
  if (typeof error === 'object' && error !== null && 'graphQLErrors' in error) {
    const gqlErrors = (error as { graphQLErrors?: GraphQLErrorItem[] }).graphQLErrors;
    const firstError = Array.isArray(gqlErrors) ? gqlErrors[0] : undefined;
    const gqlCode = firstError?.extensions?.code;
    const gqlMessage = firstError?.message;

    if (firstError?.extensions?.reason) return scheduleError(error, fallback);
    switch (gqlCode) {
      case 'CONFLICT':
        return 'This volunteer already has a schedule for this shift.';
      case 'BAD_USER_INPUT':
        if (gqlMessage?.toLowerCase().includes('quota')) {
          return 'This shift has reached its maximum volunteer quota.';
        }
        if (gqlMessage?.toLowerCase().includes('volunteer role')) {
          return 'Only accounts with the VOLUNTEER role can be assigned to a shift.';
        }
        return gqlMessage || 'Invalid schedule assignment input.';
      case 'FORBIDDEN':
        return 'You do not have permission to perform this action.';
      case 'UNAUTHENTICATED':
        return 'Your session has expired. Please sign in again.';
      case 'NOT_FOUND':
        return 'Volunteer, shift, or schedule assignment was not found.';
      default:
        return gqlMessage || fallback;
    }
  }

  if (error instanceof Error) {
    return error.message || fallback;
  }

  return fallback;
}
