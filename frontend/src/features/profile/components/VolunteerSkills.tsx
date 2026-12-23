import { Button } from '@/shared/components/Button';
import {
  Combobox,
  type ComboboxOption,
} from '@/shared/components/Combobox';

interface VolunteerSkillsProps {
  skills: ComboboxOption[];
  selectedIds: number[];
  isEditing: boolean;
  onToggle: (id: number) => void;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

export function VolunteerSkills({
  skills,
  selectedIds,
  isEditing,
  onToggle,
  loading = false,
  error = null,
  onRetry,
}: VolunteerSkillsProps) {
  const selectedSkills = skills.filter((skill) =>
    selectedIds.includes(skill.id),
  );

  if (!isEditing) {
    return (
      <section aria-labelledby="profile-skills-heading">
        <h3
          id="profile-skills-heading"
          className="mb-3 text-[15px] font-semibold text-gray-600"
        >
          Skills
        </h3>

        {loading ? (
          <ul
            className="flex flex-wrap gap-2"
            aria-label="Loading skills"
          >
            {[1, 2, 3].map((item) => (
              <li
                key={item}
                className="h-7 w-20 animate-pulse rounded-full bg-gray-200"
              />
            ))}
          </ul>
        ) : error ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-red-600" role="alert">
              Unable to load skills.
            </p>

            {onRetry && (
              <Button
                type="button"
                variant="outline"
                onClick={onRetry}
              >
                Retry
              </Button>
            )}
          </div>
        ) : selectedSkills.length === 0 ? (
          <p className="text-sm italic text-gray-400">
            No skills added yet
          </p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {selectedSkills.map((skill) => (
              <li
                key={skill.id}
                className="rounded-full bg-[#e8efe5] px-3 py-1 text-[13px] font-medium text-[#3f5139]"
              >
                {skill.name}
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  }

  return (
    <div className="space-y-2">
      <h3 className="text-[15px] font-semibold text-gray-600">
        Skills
      </h3>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading available skills...</p>
      ) : error ? (
        <div className="flex items-center gap-3">
          <p className="text-sm text-red-600" role="alert">
            Unable to load skills.
          </p>
          {onRetry && (
            <Button type="button" variant="outline" onClick={onRetry}>
              Retry
            </Button>
          )}
        </div>
      ) : skills.length === 0 ? (
        <p className="text-sm italic text-gray-400">
          No available skills now
        </p>
      ) : (
        <Combobox
          options={skills}
          selectedIds={selectedIds}
          onToggle={onToggle}
          placeholder="Select your skills..."
        />
      )}

      <p className="text-xs text-muted-foreground">
        {selectedIds.length} skill
        {selectedIds.length !== 1 ? 's' : ''} selected
      </p>

      <p className="text-xs text-muted-foreground">
        Select the skills that match your experience.
      </p>
    </div>
  );
}
