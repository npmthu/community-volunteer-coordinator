import { Navigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';

import { selectAuth, userHydrated, type AppDispatch } from '../../app/store';
import {
  MeProfileDocument,
  useMeProfileQuery,
  useGetSkillsQuery,
  useUpdateUserProfileMutation,
  type UpdateUserProfileMutationVariables,
} from '../../generated/graphql';
import { ProfileForm } from './components/ProfileForm';

export function MyProfilePage() {
  const { user, status } = useSelector(selectAuth);
  const dispatch = useDispatch<AppDispatch>();
  const location = useLocation();

  const { data, loading, error, refetch } = useMeProfileQuery({
    skip: !user || status === 'hydrating' || status === 'anonymous',
  });

  const isVolunteer = data?.meProfile.role === 'VOLUNTEER';

  const {
    data: skillsData,
    loading: skillsLoading,
    error: skillsError,
    refetch: refetchSkills,
  } = useGetSkillsQuery({
    skip: !isVolunteer,
  });

  const [updateUserProfile, { loading: saving }] =
    useUpdateUserProfileMutation();

  if (status === 'hydrating') {
    return (
      <p className="p-8 text-center text-muted-foreground">
        Loading profile...
      </p>
    );
  }

  if (status === 'anonymous' || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (loading) {
    return (
      <p className="p-8 text-center text-muted-foreground">
        Loading profile...
      </p>
    );
  }

  if (error || !data?.meProfile) {
    return (
      <div className="p-8 text-center">
        <p className="text-sm text-red-600" role="alert">
          Unable to load your profile.
        </p>
        <button
          type="button"
          className="mt-3 underline"
          onClick={() => void refetch()}
        >
          Retry
        </button>
      </div>
    );
  }

  const profile = data.meProfile;

  const handleSave = async (
    input: UpdateUserProfileMutationVariables['input'],
  ) => {
    const result = await updateUserProfile({
      variables: { input },
      refetchQueries: [{ query: MeProfileDocument }],
      awaitRefetchQueries: true,
    });

    const updatedProfile = result.data?.updateUserProfile;

    if (!updatedProfile) {
      throw new Error('Profile update returned no data.');
    }

    dispatch(
      userHydrated({
        id: user.id,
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
          <p className="mt-2 text-sm text-muted-foreground">
            View your account information.
          </p>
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
