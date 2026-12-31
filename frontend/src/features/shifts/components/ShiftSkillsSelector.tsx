import { useGetSkillsQuery } from '@/generated/graphql';
import { Combobox } from '@/shared/components/Combobox';
import type { ComboboxOption } from '@/shared/components/Combobox';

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

  const options: ComboboxOption[] = (skillsData?.skills ?? []).map((skill) => ({
    id: skill.id,
    name: skill.name,
  }));

  const handleToggle = (id: number) => {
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

      <p className="text-xs text-slate-500">Select the skills volunteers need for this shift.</p>
    </section>
  );
}
