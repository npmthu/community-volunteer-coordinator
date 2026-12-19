
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Button } from '@/shared/components/Button';
import { Input } from '@/shared/components/Input';
import { Label } from '@/shared/components/Label';
import { UserAvatar } from '@/shared/components/UserAvatar';
import { VolunteerSkills } from './VolunteerSkills';
import type { UserProfile } from '../data/profileMockData';

interface ProfileFormProps {
  profile: UserProfile;
  onSave: (updatedProfile: UserProfile) => void;
}

const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const PHONE_REGEX = /^(0[35789]\d{8}|\+84[35789]\d{8})$/;

export function ProfileForm({ profile, onSave }: ProfileFormProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState(profile.fullName);
  const [phone, setPhone] = useState(profile.phone);
  const [skills, setSkills] = useState(profile.skills);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl ?? null);
  const [avatarError, setAvatarError] = useState('');

  useEffect(() => () => {
    if (avatarUrl?.startsWith('blob:')) URL.revokeObjectURL(avatarUrl);
  }, [avatarUrl]);

  const normalizedPhone = phone.trim();
 const phoneError =
  normalizedPhone &&
  (normalizedPhone.length > 20 || !PHONE_REGEX.test(normalizedPhone))
    ? 'Enter a valid phone number (Vietnamese format or +84, maximum 20 characters).'
    : '';

  const handleCancel = () => {
    setFullName(profile.fullName);
    setPhone(profile.phone);
    setSkills(profile.skills);
    setAvatarUrl(profile.avatarUrl ?? null);
    setAvatarError('');
    setIsEditing(false);
  };

  const handleAvatarChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
      setAvatarError('Please select a JPG, PNG, or WEBP image.');
      return;
    }
    if (file.size > MAX_AVATAR_SIZE) {
      setAvatarError('Image size must not exceed 5 MB.');
      return;
    }

    setAvatarError('');
    setAvatarUrl(URL.createObjectURL(file));
  };

  const handleSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!fullName.trim() || phoneError) return;

    onSave({
      ...profile,
      fullName: fullName.trim(),
      phone: normalizedPhone || '',
      skills,
      avatarUrl,
    });
    setIsEditing(false);
  };

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <form onSubmit={handleSave}>
        <div className="flex flex-col gap-5 border-b border-border p-6 sm:flex-row sm:items-center">
          <div className="relative w-fit">
            <UserAvatar
              name={fullName}
              avatarUrl={avatarUrl}
              size="lg"
              className="!h-20 !w-20 !text-2xl !bg-[#e8efe5] !text-[#3f5139]"
            />
            {isEditing && (
              <label
                title="Change profile picture"
                className="absolute bottom-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#3f5139] text-white shadow"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" aria-hidden="true">
                  <path d="M14 4h-4L8 7H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2-3Z" />
                  <circle cx="12" cy="13" r="3" />
                </svg>
                <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={handleAvatarChange} />
              </label>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-semibold">{fullName}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{profile.email}</p>
            <span className="mt-2 inline-flex rounded-full bg-[#e8efe5] px-3 py-1 text-xs font-semibold text-[#3f5139]">
              {profile.role === 'VOLUNTEER' ? 'Volunteer' : 'Coordinator'}
            </span>
          </div>

          {!isEditing && (
            <Button type="button" onClick={() => setIsEditing(true)} className="bg-[#3f5139] text-white hover:bg-[#34442f]">
              Edit Profile
            </Button>
          )}
        </div>

        <div className="space-y-6 p-6">
          <div>
            <h3 className="text-lg font-semibold">Personal Information</h3>
            <p className="mt-1 text-sm text-muted-foreground">Manage your personal details.</p>
          </div>

          {avatarError && <p className="text-sm text-red-600">{avatarError}</p>}
          {isEditing && <p className="text-xs text-muted-foreground">Avatar: JPG, PNG or WEBP, maximum 5 MB.</p>}

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="profile-full-name">Full Name</Label>
              <Input id="profile-full-name" value={fullName} disabled={!isEditing} required onChange={(event) => setFullName(event.target.value)} />
              {isEditing && !fullName.trim() && <p className="text-sm text-red-600">Full Name is required.</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="profile-phone">Phone Number</Label>
              <Input id="profile-phone" value={phone} disabled={!isEditing} onChange={(event) => setPhone(event.target.value)} error={isEditing && !!phoneError} />
              {isEditing && phoneError && <p className="text-sm text-red-600">{phoneError}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="profile-email">Email Address</Label>
              <Input id="profile-email" value={profile.email} disabled className="bg-muted text-muted-foreground" />
              <p className="text-xs text-muted-foreground">Email cannot be changed.</p>
            </div>

            <div className="space-y-2">
              <Label>Role</Label>
              <Input value={profile.role === 'VOLUNTEER' ? 'Volunteer' : 'Coordinator'} disabled className="bg-muted text-muted-foreground" />
            </div>
          </div>

          {profile.role === 'VOLUNTEER' && (
            <div className="border-t border-border pt-5">
              <VolunteerSkills skills={skills} onChange={setSkills} disabled={!isEditing} />
            </div>
          )}

          {isEditing && (
            <div className="flex justify-end gap-3 border-t border-border pt-5">
              <Button type="button" variant="outline" onClick={handleCancel}>Cancel</Button>
              <Button type="submit" disabled={!fullName.trim() || !!phoneError} className="bg-[#3f5139] text-white hover:bg-[#34442f]">
                Save Changes
              </Button>
            </div>
          )}
        </div>
      </form>
    </section>
  );
}
