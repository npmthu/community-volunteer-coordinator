import { useState } from 'react';
import { Button } from '@/shared/components/Button';
import { Input } from '@/shared/components/Input';
import { Label } from '@/shared/components/Label';
import type { ComboboxOption } from '@/shared/components/Combobox';
import { VolunteerSkills } from './VolunteerSkills';

type ProfileRole = 'COORDINATOR' | 'VOLUNTEER' | (string & {});

interface ProfileFormProps {
  fullName: string;
  email: string;
  role: ProfileRole;
  phone?: string;
  skills?: ComboboxOption[];
  initialSkillIds?: number[];
}

export function ProfileForm({
  fullName,
  email,
  role,
  phone = '',
  skills = [],
  initialSkillIds = [],
}: ProfileFormProps) {
  const [isEditing, setIsEditing] = useState(false);

  const [savedFullName, setSavedFullName] = useState(fullName);
  const [savedPhone, setSavedPhone] = useState(phone);
  const [savedSkillIds, setSavedSkillIds] = useState(initialSkillIds);

  const [draftFullName, setDraftFullName] = useState(fullName);
  const [draftPhone, setDraftPhone] = useState(phone);
  const [draftSkillIds, setDraftSkillIds] = useState(initialSkillIds);

  const displayRole = role === 'VOLUNTEER' ? 'Volunteer' : 'Coordinator';

  const handleEdit = () => {
    setDraftFullName(savedFullName);
    setDraftPhone(savedPhone);
    setDraftSkillIds(savedSkillIds);
    setIsEditing(true);
  };

  const handleCancel = () => {
    setDraftFullName(savedFullName);
    setDraftPhone(savedPhone);
    setDraftSkillIds(savedSkillIds);
    setIsEditing(false);
  };

  const handleSave = () => {
    setSavedFullName(draftFullName);
    setSavedPhone(draftPhone);
    setSavedSkillIds(draftSkillIds);
    setIsEditing(false);
  };

  const handleSkillToggle = (id: number) => {
    setDraftSkillIds((current) =>
      current.includes(id) ? current.filter((skillId) => skillId !== id) : [...current, id],
    );
  };

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="flex flex-col gap-5 border-b border-border p-6 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-semibold">{savedFullName || 'Name not available'}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{email}</p>
          <span className="mt-2 inline-flex rounded-full bg-[#e8efe5] px-3 py-1 text-xs font-semibold text-[#3f5139]">
            {displayRole}
          </span>
        </div>

        {!isEditing && (
          <Button
            type="button"
            className="bg-[#4F7D45] text-white hover:bg-[#3F6538]"
            onClick={handleEdit}
          >
            Edit Profile
          </Button>
        )}
      </div>

      <div className="space-y-6 p-6">
        <div>
          <h3 className="text-lg font-semibold">Personal Information</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {isEditing ? 'Update your personal information.' : 'View your account details.'}
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="profile-full-name">Full Name</Label>
            <Input
              id="profile-full-name"
              value={isEditing ? draftFullName : savedFullName}
              disabled={!isEditing}
              onChange={(event) => setDraftFullName(event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-phone">Phone Number</Label>
            <Input
              id="profile-phone"
              value={isEditing ? draftPhone : savedPhone}
              placeholder="Enter your phone number"
              disabled={!isEditing}
              onChange={(event) => setDraftPhone(event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-email">Email Address</Label>
            <Input id="profile-email" value={email} disabled />
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-role">Role</Label>
            <Input id="profile-role" value={displayRole} disabled />
          </div>
        </div>

        {role === 'VOLUNTEER' && (
          <VolunteerSkills
            skills={skills}
            selectedIds={isEditing ? draftSkillIds : savedSkillIds}
            isEditing={isEditing}
            onToggle={handleSkillToggle}
          />
        )}

        {isEditing && (
          <div className="flex justify-end gap-3 border-t border-border pt-5">
            <Button type="button" variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button
              type="button"
              className="bg-[#4F7D45] text-white hover:bg-[#3F6538]"
              onClick={handleSave}
            >
              Save Changes
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
