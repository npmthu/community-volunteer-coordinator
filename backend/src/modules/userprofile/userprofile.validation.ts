import { GraphQLError } from 'graphql';
import type { AuthUser } from '../../middleware/auth.js';

export interface UpdateUserProfileInput {
  fullName?: string | null;
  phone?: string | null;
  gender?: 'FEMALE' | 'MALE' | 'OTHER' | null;
  dateOfBirth?: string | null;
  location?: string | null;
  isAvailable?: boolean | null;
  skillIds?: number[] | null;
}

function badUserInput(message: string): never {
  throw new GraphQLError(message, {
    extensions: { code: 'BAD_USER_INPUT' },
  });
}

export function requireAuth(currentUser: AuthUser | null): AuthUser {
  if (!currentUser) {
    throw new GraphQLError('UNAUTHENTICATED', {
      extensions: { code: 'UNAUTHENTICATED' },
    });
  }
  return currentUser;
}

export function assertOwnerOrThrow(actor: AuthUser, targetUserId: number): void {
  if (actor.userId !== targetUserId) {
    throw new GraphQLError('FORBIDDEN: You can only manage your own profile', {
      extensions: { code: 'FORBIDDEN' },
    });
  }
}

export function validateUpdateProfileInput(
  input: UpdateUserProfileInput,
  actorRole: AuthUser['role'],
) {
  const data: {
    fullName?: string;
    phone?: string | null;
    gender?: 'FEMALE' | 'MALE' | 'OTHER' | null;
    dateOfBirth?: Date | null;
    location?: string | null;
    isAvailable?: boolean | null;
    skillIds?: number[];
  } = {};

  if (input.fullName !== undefined) {
    const trimmed = (input.fullName ?? '').trim();
    if (trimmed.length === 0 || trimmed.length > 100) {
      badUserInput('INVALID_INPUT: fullName must be between 1 and 100 characters');
    }
    data.fullName = trimmed;
  }

  if (input.phone !== undefined) {
    const phone = input.phone?.trim() ?? null;
    if (phone && phone.length > 20) {
      badUserInput('INVALID_INPUT: phone is too long');
    }
    data.phone = phone;
  }

  if (input.gender !== undefined) {
    data.gender = input.gender;
  }

  if (input.dateOfBirth !== undefined) {
    if (input.dateOfBirth === null) {
      data.dateOfBirth = null;
    } else {
      const dob = new Date(input.dateOfBirth);
      if (Number.isNaN(dob.getTime())) {
        badUserInput('INVALID_INPUT: dateOfBirth is invalid');
      }
      if (dob.getTime() > Date.now()) {
        badUserInput('INVALID_INPUT: dateOfBirth cannot be in the future');
      }
      data.dateOfBirth = dob;
    }
  }

  if (input.location !== undefined) {
    const loc = input.location?.trim() ?? null;
    if (loc && loc.length > 150) {
      badUserInput('INVALID_INPUT: location is too long');
    }
    data.location = loc;
  }

  if (input.isAvailable !== undefined) {
    // Đúng rule DB: COORDINATOR luôn có is_available = NULL
    data.isAvailable = actorRole === 'COORDINATOR' ? null : input.isAvailable;
  }

  if (input.skillIds !== undefined && input.skillIds !== null) {
    const uniqueIds = [...new Set(input.skillIds)];
    if (uniqueIds.some((id) => !Number.isInteger(id) || id <= 0)) {
      badUserInput('INVALID_INPUT: invalid skillIds');
    }
    data.skillIds = uniqueIds;
  }

  return data;
}
