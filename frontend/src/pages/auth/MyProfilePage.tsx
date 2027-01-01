import { Navigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';

import { selectAuth, userHydrated, type AppDispatch } from '../../app/store';
import {
  useMeProfileQuery,
  useGetSkillsQuery,
  useUpdateUserProfileMutation,
  type UpdateUserProfileMutationVariables,
} from '../../generated/graphql';
import { ProfileForm } from '../../features/profile/components/ProfileForm';
import { Button } from '@/shared/components/button';

export function MyProfilePage() {
  const { user, status } = useSelector(selectAuth);
  const dispatch = useDispatch<AppDispatch>();
  const location = useLocation();

  const { data, loading, error, refetch } = useMeProfileQuery({
    skip: !user || status === 'hydrating' || status === 'anonymous',
  });

  // The auth role is already known, so the skills list can load in parallel
  // with the profile instead of waiting for it. The profile response stays
  // authoritative for what the form renders.
  const {
    data: skillsData,
    loading: skillsLoading,
    error: skillsError,
    refetch: refetchSkills,
  } = useGetSkillsQuery({
    skip: user?.role !== 'VOLUNTEER',
  });

  const [updateUserProfile, { loading: saving }] = useUpdateUserProfileMutation();

  if (status === 'hydrating') {
    return <p className="p-8 text-center text-muted-foreground">Loading profile...</p>;
  }

  if (status === 'anonymous' || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Only block on the first load; a background refetch keeps the form mounted.
  if (loading && !data) {
    return <p className="p-8 text-center text-muted-foreground">Loading profile...</p>;
  }

  if (!data?.meProfile) {
    return (
      <div className="p-8 text-center">
        <p className="text-sm text-destructive" role="alert">
          {error?.message ?? 'Unable to load your profile.'}
        </p>
        <Button
          type="button"
          variant="link"
          className="mt-3 h-auto px-0"
          onClick={() => void refetch()}
        >
          Retry
        </Button>
      </div>
    );
  }

  const profile = data.meProfile;

  const handleSave = async (input: UpdateUserProfileMutationVariables['input']) => {
    // The mutation returns the updated profile with its id, so Apollo
    // normalization refreshes the cached MeProfile query on its own.
    const result = await updateUserProfile({
      variables: { input },
    });

    const updatedProfile = result.data?.updateUserProfile;

    if (!updatedProfile) {
      throw new Error('Profile update returned no data.');
    }

    dispatch(
      userHydrated({
        id: updatedProfile.id,
        email: updatedProfile.email,
        fullName: updatedProfile.fullName,
        role: updatedProfile.role,
      }),
    );
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        <div>
          <h1 className="text-2xl font-bold">My Profile</h1>
          <p className="mt-2 text-sm text-muted-foreground">View your account information.</p>
        </div>

        <ProfileForm
          fullName={profile.fullName}
          email={profile.email}
          role={profile.role}
          phone={profile.phone ?? ''}
          skills={(skillsData?.skills ?? []).map((skill) => ({
            id: skill.id,
            name: skill.name,
          }))}
          initialSkillIds={profile.skills.map((skill) => skill.id)}
          skillsLoading={skillsLoading}
          skillsError={skillsError ? 'Unable to load skills.' : null}
          onRetrySkills={() => void refetchSkills()}
          onSave={handleSave}
          saving={saving}
        />
      </main>
    </div>
  );
}
