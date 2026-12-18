import axios from 'axios';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Camera } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  useDeleteMyAccountMutation,
  useGetMyProfileQuery,
  useUpdateMyProfileMutation,
} from '@/generated/graphql';
import type { GetMyProfileQuery } from '@/generated/graphql';
import { clearSession, userHydrated } from '@/app/store';
import { apolloClient } from '@/lib/apollo-client';
import { uploadClient } from '@/lib/upload-client';
import { Button } from '@/shared/components/Button';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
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
  const navigate = useNavigate();
  const { data, loading, error } = useGetMyProfileQuery({ fetchPolicy: 'network-only' });
  const [saveProfile] = useUpdateMyProfileMutation();
  const [deleteMyAccount, { loading: deletingAccount }] = useDeleteMyAccountMutation();
  const [editing, setEditing] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [selectedAvatar, setSelectedAvatar] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarUploadError, setAvatarUploadError] = useState<string | null>(null);
  const [avatarUploadSuccess, setAvatarUploadSuccess] = useState(false);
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
    }
  }, [profile, reset]);
  useEffect(
    () => () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    },
    [avatarPreview],
  );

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
    setEditing(true);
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
      const { data: result } = await saveProfile({
        variables: {
          ...values,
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
      setEditing(false);
    } catch (failure) {
      setError('root.server', {
        message: failure instanceof Error ? failure.message : 'Unable to save your profile.',
      });
    }
  }

  async function onDeleteProfile() {
    setDeleteError(null);
    try {
      const { data: result } = await deleteMyAccount();
      if (!result?.deleteMyAccount) throw new Error('Unable to delete your profile.');
      dispatch(clearSession());
      void apolloClient.clearStore();
      navigate('/login', { replace: true });
    } catch (failure) {
      setDeleteError(failure instanceof Error ? failure.message : 'Unable to delete your profile.');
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
          {!editing && <Button onClick={() => setEditing(true)}>Edit Profile</Button>}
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
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            {fields.map(({ name, label, type }) => (
              <div key={name}>
                <Label htmlFor={name}>{label}</Label>
                <Input
                  id={name}
                  type={type}
                  {...register(name)}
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
            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  reset(valuesOf(profile));
                  clearErrors();
                  setSelectedAvatar(null);
                  setAvatarPreview(null);
                  setAvatarUploadError(null);
                  setAvatarUploadSuccess(false);
                  if (avatarInput.current) avatarInput.current.value = '';
                  setEditing(false);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving…' : 'Save Changes'}
              </Button>
            </div>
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
        <div className="mt-8 flex justify-end border-t border-slate-200 pt-5">
          <Button
            type="button"
            variant="destructive"
            disabled={deletingAccount || isSubmitting}
            onClick={() => {
              setDeleteError(null);
              setDeleteDialogOpen(true);
            }}
          >
            Delete Profile
          </Button>
        </div>
      </section>
      <ConfirmDialog
        isOpen={deleteDialogOpen}
        onClose={() => {
          if (!deletingAccount) setDeleteDialogOpen(false);
        }}
        onConfirm={() => {
          void onDeleteProfile();
        }}
        title="Delete Profile"
        confirmLabel="Delete Profile"
        pendingLabel="Deleting…"
        isPending={deletingAccount}
      >
        {deleteError && (
          <p role="alert" className="mb-3 text-sm text-red-700">
            {deleteError}
          </p>
        )}
        <p>
          This permanently deletes your account. Accounts with events, schedules, or skills cannot
          be deleted until those records are handled separately.
        </p>
      </ConfirmDialog>
    </main>
  );
}
