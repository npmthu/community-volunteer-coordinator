import { GraphQLError } from 'graphql';

export type ErrorCode =
  'UNAUTHENTICATED' | 'FORBIDDEN' | 'NOT_FOUND' | 'BAD_USER_INPUT' | 'CONFLICT';

function graphError(message: string, code: ErrorCode, reason?: string) {
  return new GraphQLError(message, {
    extensions: { code, reason: reason ?? code } as Record<string, string>,
  });
}

export function unauthenticated(message = 'Authentication required.', reason?: string) {
  return graphError(message, 'UNAUTHENTICATED', reason);
}

export function forbidden(
  message = 'You do not have permission to perform this action.',
  reason?: string,
) {
  return graphError(message, 'FORBIDDEN', reason);
}

export function notFound(message = 'Resource not found.', reason?: string) {
  return graphError(message, 'NOT_FOUND', reason);
}

export function badUserInput(message: string, reason?: string) {
  return graphError(message, 'BAD_USER_INPUT', reason);
}

export function conflict(message: string, reason?: string) {
  return graphError(message, 'CONFLICT', reason);
}
