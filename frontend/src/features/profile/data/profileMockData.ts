export type ProfileRole = 'COORDINATOR' | 'VOLUNTEER';

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: ProfileRole;
  skills: string[];
  avatarUrl?: string | null;
}

export const mockVolunteerProfile: UserProfile = {
  id: 'volunteer-001',
  fullName: 'Nguyen Van An',
  email: 'an.nguyen@example.com',
  phone: '0901234567',
  role: 'VOLUNTEER',
  skills: ['Event Support', 'Communication', 'Photography'],
};

export const mockCoordinatorProfile: UserProfile = {
  id: 'coordinator-001',
  fullName: 'Tran Minh Anh',
  email: 'anh.tran@example.com',
  phone: '0912345678',
  role: 'COORDINATOR',
  skills: [],
};

export const availableSkills: string[] = [
  'Event Support',
  'Communication',
  'Photography',
  'First Aid',
  'Teaching',
  'Fundraising',
  'Logistics',
  'Translation',
];
