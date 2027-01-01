import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UserProfileService } from './userprofile.service.js';
import type { UserProfileRepository } from './userprofile.repository.js';
import type { AuthUser } from '../../middleware/auth.js';

const volunteerUser: AuthUser = {
  userId: 10,
  role: 'VOLUNTEER',
  email: 'vol@example.com',
};

const coordinatorUser: AuthUser = {
  userId: 20,
  role: 'COORDINATOR',
  email: 'coord@example.com',
};

describe('UserProfileService', () => {
  let repo: {
    findById: ReturnType<typeof vi.fn>;
    updateProfile: ReturnType<typeof vi.fn>;
    deactivateProfile: ReturnType<typeof vi.fn>;
  };
  let service: UserProfileService;

  beforeEach(() => {
    repo = {
      findById: vi.fn(),
      updateProfile: vi.fn(),
      deactivateProfile: vi.fn(),
    };
    service = new UserProfileService(repo as unknown as UserProfileRepository);
  });

  it('throws UNAUTHENTICATED when currentUser is null', async () => {
    await expect(service.getMyProfile(null)).rejects.toThrow('UNAUTHENTICATED');
    await expect(service.updateUserProfile(null, 10, { fullName: 'A' })).rejects.toThrow(
      'UNAUTHENTICATED',
    );
    await expect(service.deactivateUserProfile(null, 10)).rejects.toThrow('UNAUTHENTICATED');
  });

  it('throws FORBIDDEN when accessing or modifying another user profile', async () => {
    await expect(service.getUserProfile(volunteerUser, 99)).rejects.toThrow('FORBIDDEN');
    await expect(
      service.updateUserProfile(volunteerUser, 99, { fullName: 'Hack' }),
    ).rejects.toThrow('FORBIDDEN');
    await expect(service.deactivateUserProfile(volunteerUser, 99)).rejects.toThrow('FORBIDDEN');
  });

  it('forces isAvailable to null for COORDINATOR', async () => {
    repo.findById.mockResolvedValue({ id: 20 });
    repo.updateProfile.mockResolvedValue({ id: 20, isAvailable: null });

    await service.updateUserProfile(coordinatorUser, 20, {
      fullName: 'Lead',
      isAvailable: true,
    });

    expect(repo.updateProfile).toHaveBeenCalledWith(
      20,
      expect.objectContaining({
        fullName: 'Lead',
        isAvailable: null,
      }),
    );
  });

  it('throws NOT_FOUND when profile does not exist', async () => {
    repo.findById.mockResolvedValue(null);

    await expect(service.getMyProfile(volunteerUser)).rejects.toThrow('NOT_FOUND');
  });
});
