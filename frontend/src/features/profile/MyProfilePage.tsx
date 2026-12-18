import axios from 'axios';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useDispatch } from 'react-redux';
import { Camera } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  useGetMyProfileQuery,
  useUpdateMyProfileMutation,
  useUpdateMyVolunteerSkillsMutation,
} from '@/generated/graphql';
import type { GetMyProfileQuery } from '@/generated/graphql';
import { userHydrated } from '@/app/store';
import { uploadClient } from '@/lib/upload-client';
import { Button } from '@/shared/components/Button';
import { Input } from '@/shared/components/Input';
import { Label } from '@/shared/components/Label';
import { UserAvatar } from '@/shared/components/UserAvatar';
import { phoneNumberSchema } from './profile.validation';

const MAX_AVATAR_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const schema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required.').max(100),
  email: z.string().trim().email('Enter a valid email.').max(254),
  phone: phoneNumberSchema,
});
type Values = z.infer<typeof schema>;
const fields = [
  { name: 'fullName', label: 'Full Name', type: 'text' },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'phone', label: 'Phone Number', type: 'tel' },
] as const;
const valuesOf = (user: GetMyProfileQuery['me']): Values => ({
  fullName: user?.fullName ?? '',
  email: user?.email ?? '',
  phone: user?.phone ?? '',
});

export function MyProfilePage() {
  const dispatch = useDispatch();
  const { data, loading, error } = useGetMyProfileQuery({ fetchPolicy: 'network-only' });
  const [saveProfile] = useUpdateMyProfileMutation();
  const [saveSkills] = useUpdateMyVolunteerSkillsMutation();
  const [editing, setEditing] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [selectedAvatar, setSelectedAvatar] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarUploadError, setAvatarUploadError] = useState<string | null>(null);
  const [avatarUploadSuccess, setAvatarUploadSuccess] = useState(false);
  const [selectedSkillIds, setSelectedSkillIds] = useState<number[]>([]);
  const [skillsDropdownOpen, setSkillsDropdownOpen] = useState(false);
  const [skillSearch, setSkillSearch] = useState('');
  const avatarInput = useRef<HTMLInputElement>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: valuesOf(null) });
  const profile = data?.me;
  useEffect(() => {
    if (profile) {
      reset(valuesOf(profile));
      setAvatarUrl(profile.avatarUrl);
      setSelectedSkillIds(data?.myVolunteerSkills.map(({ id }) => id) ?? []);
    }
  }, [profile, reset]);
  useEffect(
    () => () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    },
    [avatarPreview],
  );

  function startEditing() {
    setSelectedSkillIds(data?.myVolunteerSkills.map(({ id }) => id) ?? []);
    setEditing(true);
  }

  function onAvatarSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setAvatarUploadError(null);
    setAvatarUploadSuccess(false);
    if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
      setAvatarUploadError('Choose a JPEG, PNG, or WebP image.');
      setSelectedAvatar(null);
      setAvatarPreview(null);
      event.target.value = '';
      return;
    }
    if (file.size > MAX_AVATAR_FILE_SIZE) {
      setAvatarUploadError('Image must be 5 MB or smaller.');
      setSelectedAvatar(null);
      setAvatarPreview(null);
      event.target.value = '';
      return;
    }
    setSelectedAvatar(file);
    setAvatarPreview(URL.createObjectURL(file));
    startEditing();
  }

  async function onSubmit(values: Values) {
    if (!profile) return;
    clearErrors();
    setAvatarUploadError(null);
    setAvatarUploadSuccess(false);
    let nextAvatarUrl = avatarUrl || profile.avatarUrl || null;
    if (selectedAvatar) {
      const formData = new FormData();
      formData.append('file', selectedAvatar);
      try {
        const { data: result } = await uploadClient.post<{ avatarUrl: string }>('', formData);
        if (typeof result?.avatarUrl !== 'string' || !result.avatarUrl.trim()) {
          throw new Error('The server did not return an avatar URL.');
        }
        nextAvatarUrl = result.avatarUrl;
      } catch (failure) {
        const message = axios.isAxiosError<{ error?: string }>(failure)
          ? failure.response?.data?.error
          : failure instanceof Error
            ? failure.message
            : null;
        setAvatarUploadError(message || 'Unable to upload your photo. Please try again.');
        return;
      }
    }
    try {
      if (profile.role === 'VOLUNTEER') {
        await saveSkills({
          variables: { skillIds: selectedSkillIds },
          refetchQueries: ['GetMyProfile'],
          awaitRefetchQueries: true,
        });
      }
      const { data: result } = await saveProfile({
        variables: {
          fullName: values.fullName,
          email: profile.email,
          phone: values.phone || null,
          avatarUrl: nextAvatarUrl,
        },
      });
      const user = result?.updateMyProfile;
      if (!user) throw new Error('Unable to save your profile.');
      dispatch(userHydrated(user));
      setAvatarUrl(user.avatarUrl);
      setSelectedAvatar(null);
      setAvatarPreview(null);
      reset(valuesOf(user));
      setAvatarUploadSuccess(Boolean(selectedAvatar));
      if (avatarInput.current) avatarInput.current.value = '';
      setSkillsDropdownOpen(false);
      setSkillSearch('');
      setEditing(false);
    } catch (failure) {
      setError('root.server', {
        message: failure instanceof Error ? failure.message : 'Unable to save your profile.',
      });
    }
  }

  if (loading) return <main role="status">Loading profile…</main>;
  if (error || !profile)
    return <main role="alert">Unable to load your profile. Please try again.</main>;
  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="mb-6 text-3xl font-bold text-slate-950">My Profile</h1>
      <section className="coordinator-theme rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <header className="mb-6 flex items-center justify-between gap-4 border-b pb-5">
          <div className="flex items-center gap-4">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => avatarInput.current?.click()}
              aria-label="Change profile photo"
              className="group relative cursor-pointer rounded-full transition-transform hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed"
            >
              <UserAvatar
                name={profile.fullName}
                avatarUrl={avatarPreview ?? avatarUrl ?? profile.avatarUrl}
                size="lg"
                className="transition-opacity group-hover:opacity-80"
              />
              <span className="absolute bottom-0 right-0 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground shadow-sm">
                <Camera size={13} aria-hidden="true" />
              </span>
            </button>
            <input
              ref={avatarInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={onAvatarSelected}
              disabled={isSubmitting}
              className="sr-only"
              aria-label="Choose profile photo"
            />
          </div>
          <h2 className="font-semibold">Profile information</h2>
          {!editing && <Button onClick={startEditing}>Edit Profile</Button>}
        </header>
        {avatarUploadError && (
          <p role="alert" className="mb-4 text-xs font-medium text-red-600">
            {avatarUploadError}
          </p>
        )}
        {avatarUploadSuccess && (
          <p role="status" className="mb-4 text-xs font-medium text-success">
            Profile saved successfully.
          </p>
        )}
        {editing ? (
          <form
            id="profile-edit-form"
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-5"
            noValidate
          >
            {fields.map(({ name, label, type }) => (
              <div key={name}>
                <Label htmlFor={name}>{label}</Label>
                <Input
                  id={name}
                  type={type}
                  {...register(name)}
                  readOnly={name === 'email'}
                  tabIndex={name === 'email' ? -1 : undefined}
                  aria-readonly={name === 'email' ? true : undefined}
                  className={
                    name === 'email'
                      ? 'pointer-events-none cursor-default bg-slate-100 text-slate-500 caret-transparent focus:border-gray-200 focus:ring-0'
                      : undefined
                  }
                  error={Boolean(errors[name])}
                  aria-invalid={Boolean(errors[name])}
                />
                {errors[name] && (
                  <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                    {errors[name]?.message}
                  </p>
                )}
              </div>
            ))}
            {errors.root?.server && (
              <p role="alert" className="text-sm text-red-700">
                {errors.root.server.message}
              </p>
            )}
          </form>
        ) : (
          <dl className="grid gap-5 sm:grid-cols-2">
            {fields.slice(0, 3).map(({ name, label }) => (
              <div key={name}>
                <dt className="text-sm text-slate-500">{label}</dt>
                <dd>{profile[name] || 'Not provided'}</dd>
              </div>
            ))}
            <div>
              <dt className="text-sm text-slate-500">Role</dt>
              <dd className="capitalize">{profile.role.toLowerCase()}</dd>
            </div>
          </dl>
        )}
        {profile.role === 'VOLUNTEER' && (
          <section className="mt-8 border-t border-slate-200 pt-5" aria-labelledby="profile-skills">
            <h2 id="profile-skills" className="mb-3 font-semibold">
              Registered Skills
            </h2>
            {editing ? (
              <div className="space-y-3">
                <p className="text-sm text-slate-600">Choose from the available system skills.</p>
                <div className="max-w-md">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full justify-between"
                    aria-expanded={skillsDropdownOpen}
                    aria-controls="available-skills-list"
                    onClick={() => setSkillsDropdownOpen((open) => !open)}
                  >
                    {selectedSkillIds.length > 0
                      ? `${selectedSkillIds.length} skills selected`
                      : 'Select skills'}
                    <span aria-hidden="true">{skillsDropdownOpen ? '▲' : '▼'}</span>
                  </Button>
                  {skillsDropdownOpen && (
                    <div className="mt-1 rounded-md border border-slate-200 bg-white p-3 shadow-lg">
                      <Input
                        type="search"
                        aria-label="Search available skills"
                        placeholder="Search skills..."
                        value={skillSearch}
                        onChange={(event) => setSkillSearch(event.target.value)}
                        disabled={isSubmitting}
                      />
                      <fieldset
                        id="available-skills-list"
                        className="mt-2 max-h-56 space-y-2 overflow-y-auto"
                        disabled={isSubmitting}
                      >
                        <legend className="sr-only">Available skills</legend>
                        {(data?.availableVolunteerSkills ?? [])
                          .filter((skill) =>
                            skill.name
                              .toLocaleLowerCase()
                              .includes(skillSearch.trim().toLocaleLowerCase()),
                          )
                          .map((skill) => (
                            <label
                              key={skill.id}
                              className="flex cursor-pointer items-center gap-2 px-1 py-1 text-sm text-slate-700"
                            >
                              <input
                                type="checkbox"
                                checked={selectedSkillIds.includes(skill.id)}
                                onChange={(event) =>
                                  setSelectedSkillIds((current) =>
                                    event.target.checked
                                      ? [...current, skill.id]
                                      : current.filter((id) => id !== skill.id),
                                  )
                                }
                              />
                              {skill.name}
                            </label>
                          ))}
                      </fieldset>
                    </div>
                  )}
                </div>
                {selectedSkillIds.length > 0 && (
                  <ul className="flex flex-wrap gap-2" aria-label="Selected skills">
                    {(data?.availableVolunteerSkills ?? [])
                      .filter((skill) => selectedSkillIds.includes(skill.id))
                      .map((skill) => (
                        <li
                          key={skill.id}
                          className="flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700"
                        >
                          {skill.name}
                          <button
                            type="button"
                            disabled={isSubmitting}
                            aria-label={`Remove ${skill.name}`}
                            onClick={() =>
                              setSelectedSkillIds((current) =>
                                current.filter((id) => id !== skill.id),
                              )
                            }
                            className="ml-1 rounded-full px-1 text-slate-500 hover:bg-slate-200"
                          >
                            ×
                          </button>
                        </li>
                      ))}
                  </ul>
                )}
              </div>
            ) : (data?.myVolunteerSkills.length ?? 0) > 0 ? (
              <ul className="flex flex-wrap gap-2">
                {data?.myVolunteerSkills.map((skill) => (
                  <li
                    key={`catalog-${skill.id}`}
                    className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700"
                  >
                    {skill.name}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">No registered skills.</p>
            )}
          </section>
        )}
        {editing && (
          <div className="mt-6 flex justify-end gap-3 border-t border-slate-200 pt-5">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                reset(valuesOf(profile));
                clearErrors();
                setSelectedAvatar(null);
                setAvatarPreview(null);
                setSelectedSkillIds(data?.myVolunteerSkills.map(({ id }) => id) ?? []);
                setSkillsDropdownOpen(false);
                setSkillSearch('');
                setAvatarUploadError(null);
                setAvatarUploadSuccess(false);
                if (avatarInput.current) avatarInput.current.value = '';
                setEditing(false);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" form="profile-edit-form" disabled={isSubmitting}>
              {isSubmitting ? 'Saving…' : 'Save Changes'}
            </Button>
          </div>
        )}
      </section>
    </main>
  );
}
