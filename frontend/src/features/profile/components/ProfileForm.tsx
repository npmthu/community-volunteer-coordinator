import { useState, type FormEvent } from 'react';
import { Button } from '@/shared/components/Button';
import type { ComboboxOption } from '@/shared/components/Combobox';
import type { UpdateUserProfileMutationVariables } from '@/generated/graphql';
import {
  normalizePhone,
  validateFullName,
  validatePhone,
} from '../profileValidation';
import { PersonalInformation } from './PersonalInformation';
import { ProfileHeader } from './ProfileHeader';
import { VolunteerSkills } from './VolunteerSkills';

type ProfileInput = UpdateUserProfileMutationVariables['input'];

interface ProfileFormProps {
  fullName: string;
  email: string;
  // The backend schema types role as String!, so keep it a plain string and
  // render unknown values as-is instead of guessing.
  role: string;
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
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Only the draft is local state. Saved values come from props (Apollo), so
  // the form can never drift from what the server returned.
  const [draftFullName, setDraftFullName] = useState(fullName);
  const [draftPhone, setDraftPhone] = useState(phone);
  const [draftSkillIds, setDraftSkillIds] = useState(initialSkillIds);

  const fullNameError = validateFullName(draftFullName);
  const phoneError = validatePhone(draftPhone);

  const displayRole =
    role === 'VOLUNTEER'
      ? 'Volunteer'
      : role === 'COORDINATOR'
        ? 'Coordinator'
        : role;

  const resetDraft = () => {
    setDraftFullName(fullName);
    setDraftPhone(phone);
    setDraftSkillIds(initialSkillIds);
    setSaveError(null);
  };

  const handleEdit = () => {
    resetDraft();
    setSaveSuccess(false);
    setIsEditing(true);
  };

  const handleCancel = () => {
    resetDraft();
    setIsEditing(false);
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setSaveError(null);
    setSaveSuccess(false);
    if (fullNameError || phoneError) return;

    const input: ProfileInput = {
      fullName: draftFullName.trim(),
      phone: normalizePhone(draftPhone) || null,
      ...(role === 'VOLUNTEER' ? { skillIds: draftSkillIds } : {}),
    };

    try {
      await onSave(input);
      setIsEditing(false);
      setSaveSuccess(true);
    } catch (error) {
      setSaveError(
        error instanceof Error && error.message
          ? error.message
          : 'Unable to save your profile. Please try again.',
      );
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
    <form
      onSubmit={handleSave}
      className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
    >
      <ProfileHeader
        fullName={fullName}
        email={email}
        displayRole={displayRole}
        isEditing={isEditing}
        onEdit={handleEdit}
      />

      <div className="p-6">
        {saveSuccess && !isEditing && (
          <p className="mb-4 text-sm text-success" role="status">
            Profile updated successfully.
          </p>
        )}

        <PersonalInformation
          isEditing={isEditing}
          email={email}
          displayRole={displayRole}
          fullName={fullName}
          phone={phone}
          draftFullName={draftFullName}
          draftPhone={draftPhone}
          onFullNameChange={setDraftFullName}
          onPhoneChange={setDraftPhone}
          fullNameError={fullNameError}
          phoneError={phoneError}
        />

        {role === 'VOLUNTEER' && (
          <div className="mt-6">
            <VolunteerSkills
              skills={skills}
              selectedIds={isEditing ? draftSkillIds : initialSkillIds}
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
              <p className="mb-3 text-sm text-destructive" role="alert">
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
                type="submit"
                disabled={saving || !!fullNameError || !!phoneError}
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </form>
  );
}