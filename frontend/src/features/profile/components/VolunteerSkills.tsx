interface VolunteerSkillsProps {
  skills?: string[];
}

export function VolunteerSkills({ skills = [] }: VolunteerSkillsProps) {
  if (skills.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium">Skills</h3>
      <div className="flex flex-wrap gap-2">
        {skills.map((skill) => (
          <span
            key={skill}
            className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground"
          >
            {skill}
          </span>
        ))}
      </div>
    </div>
  );
}
