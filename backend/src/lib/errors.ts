import { GraphQLError } from 'graphql';

export function unauthenticated(message = 'Authentication required.') {
  return new GraphQLError(message, { extensions: { code: 'UNAUTHENTICATED' } });
}

export function forbidden(message = 'You do not have permission to perform this action.') {
  return new GraphQLError(message, { extensions: { code: 'FORBIDDEN' } });
}

export function notFound(message = 'Resource not found.') {
  return new GraphQLError(message, { extensions: { code: 'NOT_FOUND' } });
}

export function badUserInput(message: string, reason?: string) {
  return new GraphQLError(message, {
    extensions: { code: 'BAD_USER_INPUT', ...(reason ? { reason } : {}) },
  });
}

export function conflict(message: string, reason?: string) {
  return new GraphQLError(message, {
    extensions: { code: 'CONFLICT', ...(reason ? { reason } : {}) },
  });
}
