const messages: Record<string, string> = {
  SHIFT_FULL: 'Out of slots',
  TIME_OVERLAP: 'Conflicts with existing schedule',
  SHIFT_STARTED: 'This shift has already started.',
  ALREADY_ASSIGNED: 'You are already assigned to this shift.',
  NOT_WAITLISTED: 'This volunteer is no longer on the waitlist. Refresh the plan.',
  USE_PROMOTE: 'Use Promote in the planner to assign this volunteer.',
  HAS_ATTENDANCE: 'Cannot cancel after attendance is recorded.',
  TOO_LATE_TO_CANCEL: 'The cancellation deadline has passed.',
};

export function scheduleError(error: unknown, fallback: string) {
  const err = error as {
    graphQLErrors?: Array<{ extensions?: { reason?: unknown } }>;
    cause?: { extensions?: { reason?: unknown } };
    extensions?: { reason?: unknown };
  } | null;
  const reason =
    err?.graphQLErrors?.[0]?.extensions?.reason ??
    err?.cause?.extensions?.reason ??
    err?.extensions?.reason;
  if (typeof reason === 'string' && Object.hasOwn(messages, reason)) return messages[reason];
  const text = error instanceof Error ? error.message : '';
  if (/shift is full|quota/i.test(text)) return messages.SHIFT_FULL;
  if (/overlap|conflict/i.test(text)) return messages.TIME_OVERLAP;
  return text || fallback;
}
