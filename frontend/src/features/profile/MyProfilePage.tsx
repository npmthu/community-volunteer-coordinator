
import { useSelector } from 'react-redux';

import { selectAuth } from '../../app/store';
import { ProfileForm } from './components/ProfileForm';

export function MyProfilePage() {
  const { user, status } = useSelector(selectAuth);

  if (status === 'hydrating') {
    return <p className="p-8 text-center text-muted-foreground">Loading profile...</p>;
  }

  if (!user) {
    return <p className="p-8 text-center text-muted-foreground">Please sign in to view your profile.</p>;
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        <div>
          <h1 className="text-2xl font-bold">My Profile</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            View your account information.
          </p>
        </div>

        <ProfileForm
          fullName={user.fullName ?? ''}
          email={user.email ?? ''}
          role={user.role}
        />
      </main>
    </div>
  );
}
