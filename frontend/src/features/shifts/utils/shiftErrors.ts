type GqlErrorLike = { extensions?: { code?: unknown } };

export function getErrorMessage(error: unknown) {
  // `graphQLErrors` là Apollo Client 3, `errors` là Apollo Client 4
  const e = error as { graphQLErrors?: GqlErrorLike[]; errors?: GqlErrorLike[] } | null;
  const code = (e?.graphQLErrors ?? e?.errors)?.[0]?.extensions?.code;

  if (code === 'UNAUTHENTICATED') {
    return 'You need to sign in before managing shifts.';
  }

  if (code === 'FORBIDDEN') {
    return 'You do not have permission to manage shifts for this event.';
  }

  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}
