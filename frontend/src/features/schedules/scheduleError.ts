export const requiredSkillMessage =
  'To apply directly, you need at least one of the required skills for this shift.';

const messages: Record<string, string> = {
  SHIFT_FULL: 'Out of slots',
  TIME_OVERLAP: 'Conflicts with existing schedule',
  SHIFT_STARTED: 'This shift has already started.',
  ALREADY_ASSIGNED: 'You are already assigned to this shift.',
  NOT_WAITLISTED: 'This volunteer is no longer on the waitlist. Refresh the plan.',
  USE_PROMOTE: 'Use Promote in the planner to assign this volunteer.',
  HAS_ATTENDANCE: 'Cannot cancel after attendance is recorded.',
  TOO_LATE_TO_CANCEL: 'Shifts cannot be cancelled within 24 hours of the shift start time.',
  MISSING_REQUIRED_SKILL: requiredSkillMessage,
  MISSING_REQUIRED_SKILLS: requiredSkillMessage,
  SKILL_MISMATCH: requiredSkillMessage,
  EXPERIENCE_REQUIRED: 'This shift requires prior volunteer experience.',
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
  if (/cancellation deadline|too_late_to_cancel|24 hours/i.test(text))
    return messages.TOO_LATE_TO_CANCEL;
  if (/required skill|skill mismatch/i.test(text)) return requiredSkillMessage;
  if (/experience required|requires prior volunteer experience/i.test(text))
    return messages.EXPERIENCE_REQUIRED;
  return text || fallback;
}
