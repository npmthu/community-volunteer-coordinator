import { ChartCard } from '../components/ChartCard';

import { categoryColors } from '../utils/dashboardColors';

import { formatNumber, formatPercentage } from '../utils/dashboardFormatters';

interface SkillItem {
  skillId: number;
  skillName: string;
  count: number;
}

interface SkillsDistributionChartProps {
  data: readonly SkillItem[];
  totalVolunteers: number;
  loading?: boolean;
}

export function SkillsDistributionChart({
  data,
  totalVolunteers,
  loading = false,
}: SkillsDistributionChartProps) {
  const skills = [...data].sort(
    (a, b) => b.count - a.count || a.skillName.localeCompare(b.skillName),
  );

  return (
    <ChartCard title="Skills Distribution" description="Skill coverage among active volunteers">
      {skills.length === 0 ? (
        <div
          role="status"
          className="flex min-h-[230px] items-center justify-center text-sm text-muted-foreground"
        >
          {loading ? 'Loading skills...' : 'No skill data available'}
        </div>
      ) : (
        <div className="flex min-h-[230px] max-h-80 flex-col overflow-y-auto px-1 py-3">
          <div className="my-auto space-y-5">
            {skills.map((skill, index) => {
              const percentage = totalVolunteers > 0 ? (skill.count / totalVolunteers) * 100 : null;

              const progress = Math.min(100, Math.max(0, percentage ?? 0));

              const color = categoryColors[index % categoryColors.length];

              return (
                <div key={skill.skillId} className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <span className="min-w-0 break-words text-sm font-medium text-foreground">
                      {skill.skillName}
                    </span>

                    <div className="flex shrink-0 items-center gap-3">
                      <span className="text-sm font-semibold tabular-nums">
                        {formatNumber(skill.count)}
                      </span>

                      <span className="w-14 text-right text-xs tabular-nums text-muted-foreground">
                        {formatPercentage(percentage)}
                      </span>
                    </div>
                  </div>

                  <div
                    role="progressbar"
                    aria-label={skill.skillName}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress}
                    className="h-3 overflow-hidden rounded-sm bg-muted"
                  >
                    <div
                      className="h-full rounded-sm transition-all duration-300"
                      style={{
                        width: `${progress}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </ChartCard>
  );
}
