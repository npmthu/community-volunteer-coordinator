import { useGetSkillsQuery } from '@/generated/graphql';
import { Combobox } from '@/shared/components/Combobox';
import type { ComboboxOption } from '@/shared/components/Combobox';

export const MAX_SHIFT_SKILLS = 3;

type ShiftSkillsSelectorProps = {
  selectedIds: number[];
  onChange: (skillIds: number[]) => void;
  disabled?: boolean;
};

export function ShiftSkillsSelector({
  selectedIds,
  onChange,
  disabled = false,
}: ShiftSkillsSelectorProps) {
  const { data: skillsData, loading, error } = useGetSkillsQuery();
  const atLimit = selectedIds.length >= MAX_SHIFT_SKILLS;

  const options: ComboboxOption[] = (skillsData?.skills ?? []).map((skill) => ({
    id: skill.id,
    name: skill.name,
    disabled: atLimit && !selectedIds.includes(skill.id),
  }));

  const handleToggle = (id: number) => {
    if (atLimit && !selectedIds.includes(id)) return;
    const nextIds = selectedIds.includes(id)
      ? selectedIds.filter((skillId) => skillId !== id)
      : [...selectedIds, id];

    onChange(nextIds);
  };

  return (
    <section className="space-y-2">
      <h4 className="text-sm font-semibold text-slate-800">Required skills</h4>

      {loading ? (
        <p className="text-sm text-slate-500">Loading skills...</p>
      ) : error ? (
        <p role="alert" className="text-sm text-red-600">
          Unable to load skills.
        </p>
      ) : (
        <Combobox
          options={options}
          selectedIds={selectedIds}
          onToggle={handleToggle}
          placeholder="Select required skills..."
          disabled={disabled}
        />
      )}

      <p className="text-xs text-slate-600" aria-live="polite">
        {selectedIds.length} of {MAX_SHIFT_SKILLS} skills selected.{' '}
        {atLimit
          ? 'Remove a skill to select another.'
          : `Select up to ${MAX_SHIFT_SKILLS} required skills.`}
      </p>
    </section>
  );
}
