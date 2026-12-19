import { useState } from 'react';
import { useSelector } from 'react-redux';

import { selectAuth } from '../../app/store';
import {
  mockCoordinatorProfile,
  mockVolunteerProfile,
} from './data/profileMockData';
import type { UserProfile } from './data/profileMockData';
import { ProfileForm } from './components/ProfileForm';

export function MyProfilePage() {
  const { user } = useSelector(selectAuth);

  const [profile, setProfile] = useState<UserProfile>(() =>
    user?.role?.trim().toUpperCase() === 'COORDINATOR'
      ? mockCoordinatorProfile
      : mockVolunteerProfile
  );

  const handleSaveProfile = (updatedProfile: UserProfile) => {
    setProfile(updatedProfile);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        <div>
          <h1 className="text-2xl font-bold">My Profile</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            View and manage your personal information.
          </p>
        </div>

        <ProfileForm profile={profile} onSave={handleSaveProfile} />
      </main>
    </div>
  );
}