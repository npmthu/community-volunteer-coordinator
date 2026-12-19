import { Combobox } from '@/shared/components/Combobox';
import { Label } from '@/shared/components/Label';
import { availableSkills } from '../data/profileMockData';

interface VolunteerSkillsProps {
  skills: string[];
  onChange: (skills: string[]) => void;
  disabled?: boolean;
}

const skillOptions = availableSkills.map((name, index) => ({
  id: index + 1,
  name,
}));

export function VolunteerSkills({
  skills,
  onChange,
  disabled = false,
}: VolunteerSkillsProps) {
  const selectedIds = skills
    .map((skill) => skillOptions.find((option) => option.name === skill)?.id)
    .filter((id): id is number => id !== undefined);

  const handleToggle = (id: number) => {
    const selected = skillOptions.find((option) => option.id === id);
    if (!selected) return;

    onChange(
      skills.includes(selected.name)
        ? skills.filter((skill) => skill !== selected.name)
        : [...skills, selected.name],
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label>Skills</Label>

        {!disabled && (
          <span className="text-xs text-muted-foreground">
            {skills.length} skills selected
          </span>
        )}
      </div>

      {disabled ? (
        <div className="flex flex-wrap gap-2">
          {skills.length > 0 ? (
            skills.map((skill) => (
              <span
                key={skill}
                className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground"
              >
                {skill}
              </span>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">
              No skills added yet.
            </p>
          )}
        </div>
      ) : (
        <>
          <Combobox
            options={skillOptions}
            selectedIds={selectedIds}
            onToggle={handleToggle}
            placeholder="Select your skills..."
          />
          <p className="text-xs text-muted-foreground">
            Select the skills you can contribute as a volunteer.
          </p>
        </>
      )}
    </div>
  );
}