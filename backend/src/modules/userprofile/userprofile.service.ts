import type { AuthUser } from '../../middleware/auth.js';
import { UserProfileRepository } from './userprofile.repository.js';
import {
  assertOwnerOrThrow,
  requireAuth,
  validateUpdateProfileInput,
  type UpdateUserProfileInput,
} from './userprofile.validation.js';

export class UserProfileService {
  constructor(private readonly repo: UserProfileRepository) {}

  async getMyProfile(currentUser: AuthUser | null) {
    const actor = requireAuth(currentUser);
    const profile = await this.repo.findById(actor.userId);
    if (!profile) throw new Error('NOT_FOUND: User profile not found');
    return profile;
  }

  async getUserProfile(currentUser: AuthUser | null, targetUserId: number) {
    const actor = requireAuth(currentUser);
    // Siết ownership: chỉ chính chủ mới đọc được profile đầy đủ (tránh lộ PII chéo tài khoản)
    assertOwnerOrThrow(actor, targetUserId);

    const profile = await this.repo.findById(targetUserId);
    if (!profile) throw new Error('NOT_FOUND: User profile not found');
    return profile;
  }

  async updateUserProfile(
    currentUser: AuthUser | null,
    targetUserId: number | null | undefined,
    input: UpdateUserProfileInput,
  ) {
    const actor = requireAuth(currentUser);
    const resolvedTargetId = targetUserId ?? actor.userId;
    assertOwnerOrThrow(actor, resolvedTargetId);

    const sanitized = validateUpdateProfileInput(input, actor.role);
    return this.repo.updateProfile(resolvedTargetId, sanitized);
  }

  async deactivateUserProfile(
    currentUser: AuthUser | null,
    targetUserId: number | null | undefined,
  ) {
    const actor = requireAuth(currentUser);
    const resolvedTargetId = targetUserId ?? actor.userId;
    assertOwnerOrThrow(actor, resolvedTargetId);

    return this.repo.deactivateProfile(resolvedTargetId);
  }
}
