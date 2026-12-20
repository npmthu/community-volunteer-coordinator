import { Combobox, type ComboboxOption } from '@/shared/components/Combobox';

interface VolunteerSkillsProps {
  skills: ComboboxOption[];
  selectedIds: number[];
  isEditing: boolean;
  onToggle: (id: number) => void;
}

export function VolunteerSkills({
  skills,
  selectedIds,
  isEditing,
  onToggle,
}: VolunteerSkillsProps) {
  const selectedSkills = skills.filter((skill) => selectedIds.includes(skill.id));

  if (!isEditing) {
    if (selectedSkills.length === 0) return null;

    return (
      <div className="space-y-2">
        <h3 className="text-sm font-medium">Skills</h3>
        <div className="flex flex-wrap gap-2">
          {selectedSkills.map((skill) => (
            <span
              key={skill.id}
              className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground"
            >
              {skill.name}
            </span>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium">Skills</h3>
      <Combobox
        options={skills}
        selectedIds={selectedIds}
        onToggle={onToggle}
        placeholder="Select your skills..."
        emptyMessage="No available skills now"
      />
      <p className="text-xs text-muted-foreground">Select the skills that match your experience.</p>
    </div>
  );
}
