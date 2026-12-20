import { useState } from 'react';
import { Button } from '@/shared/components/Button';
import type { ComboboxOption } from '@/shared/components/Combobox';
import { PersonalInformation } from './PersonalInformation';
import { ProfileHeader } from './ProfileHeader';
import { VolunteerSkills } from './VolunteerSkills';

type ProfileRole = 'COORDINATOR' | 'VOLUNTEER' | (string & {});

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
}: ProfileFormProps) {
  const [isEditing, setIsEditing] = useState(false);

  const [savedFullName, setSavedFullName] = useState(fullName);
  const [savedPhone, setSavedPhone] = useState(phone);
  const [savedSkillIds, setSavedSkillIds] = useState(initialSkillIds);

  const [draftFullName, setDraftFullName] = useState(fullName);
  const [draftPhone, setDraftPhone] = useState(phone);
  const [draftSkillIds, setDraftSkillIds] = useState(initialSkillIds);

  const displayRole =
    role === 'VOLUNTEER' ? 'Volunteer' : 'Coordinator';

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
        />

        {role === 'VOLUNTEER' && (
          <div className="mt-6">
            <VolunteerSkills
              skills={skills}
              selectedIds={
                isEditing ? draftSkillIds : savedSkillIds
              }
              isEditing={isEditing}
              onToggle={handleSkillToggle}
              loading={skillsLoading}
              error={skillsError}
              onRetry={onRetrySkills}
            />
          </div>
        )}

        {isEditing && (
          <div className="mt-6 flex justify-end gap-3 border-t border-border pt-5">
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
            >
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
