import { useState } from 'react';
import { Button } from '@/shared/components/Button';
import type { ComboboxOption } from '@/shared/components/Combobox';
import type { UpdateUserProfileMutationVariables } from '@/generated/graphql';
import { PersonalInformation } from './PersonalInformation';
import { ProfileHeader } from './ProfileHeader';
import { VolunteerSkills } from './VolunteerSkills';

type ProfileRole = 'COORDINATOR' | 'VOLUNTEER' | (string & {});
type ProfileInput = UpdateUserProfileMutationVariables['input'];

interface ProfileFormProps {
  fullName: string;
  email: string;
  role: ProfileRole;
  phone?: string;
  skills?: ComboboxOption[];
  initialSkillIds?: number[];
  skillsLoading?: boolean;
  skillsError?: string | null;
  onRetrySkills?: () => void;
  onSave: (input: ProfileInput) => Promise<void>;
  saving?: boolean;
}

export function ProfileForm({
  fullName,
  email,
  role,
  phone = '',
  skills = [],
  initialSkillIds = [],
  skillsLoading = false,
  skillsError = null,
  onRetrySkills,
  onSave,
  saving = false,
}: ProfileFormProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [savedFullName, setSavedFullName] = useState(fullName);
  const [savedPhone, setSavedPhone] = useState(phone);
  const [savedSkillIds, setSavedSkillIds] = useState(initialSkillIds);

  const [draftFullName, setDraftFullName] = useState(fullName);
  const [draftPhone, setDraftPhone] = useState(phone);
  const [draftSkillIds, setDraftSkillIds] = useState(initialSkillIds);

  const phoneError = draftPhone.trim().length > 20
    ? 'Phone number must not exceed 20 characters.'
    : null;

  const displayRole =
    role === 'VOLUNTEER' ? 'Volunteer' : 'Coordinator';

  const handleEdit = () => {
    setDraftFullName(savedFullName);
    setDraftPhone(savedPhone);
    setDraftSkillIds(savedSkillIds);
    setSaveError(null);
    setIsEditing(true);
  };

  const handleCancel = () => {
    setDraftFullName(savedFullName);
    setDraftPhone(savedPhone);
    setDraftSkillIds(savedSkillIds);
    setSaveError(null);
    setIsEditing(false);
  };

  const handleSave = async () => {
    setSaveError(null);
    if (phoneError) return;

    const input: ProfileInput = {
      fullName: draftFullName.trim(),
      phone: draftPhone.trim() || null,
      ...(role === 'VOLUNTEER'
        ? { skillIds: draftSkillIds }
        : {}),
    };

    try {
      await onSave(input);
      setSavedFullName(draftFullName.trim());
      setSavedPhone(draftPhone.trim());
      setSavedSkillIds(draftSkillIds);
      setIsEditing(false);
    } catch {
      setSaveError('Unable to save your profile. Please try again.');
    }
  };

  const handleSkillToggle = (id: number) => {
    setDraftSkillIds((current) =>
      current.includes(id)
        ? current.filter((skillId) => skillId !== id)
        : [...current, id],
    );
  };

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <ProfileHeader
        fullName={savedFullName}
        email={email}
        displayRole={displayRole}
        isEditing={isEditing}
        onEdit={handleEdit}
      />

      <div className="p-6">
        <PersonalInformation
          isEditing={isEditing}
          email={email}
          displayRole={displayRole}
          savedFullName={savedFullName}
          savedPhone={savedPhone}
          draftFullName={draftFullName}
          draftPhone={draftPhone}
          onFullNameChange={setDraftFullName}
          onPhoneChange={setDraftPhone}
          phoneError={phoneError}
        />

        {role === 'VOLUNTEER' && (
          <div className="mt-6">
            <VolunteerSkills
              skills={skills}
              selectedIds={isEditing ? draftSkillIds : savedSkillIds}
              isEditing={isEditing}
              onToggle={handleSkillToggle}
              loading={skillsLoading}
              error={skillsError}
              onRetry={onRetrySkills}
            />
          </div>
        )}

        {isEditing && (
          <div className="mt-6 border-t border-border pt-5">
            {saveError && (
              <p className="mb-3 text-sm text-red-600" role="alert">
                {saveError}
              </p>
            )}

            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={handleCancel}
                disabled={saving}
              >
                Cancel
              </Button>

              <Button
                type="button"
                className="bg-[#4F7D45] text-white hover:bg-[#3F6538]"
                onClick={handleSave}
                disabled={saving || !!phoneError}
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
