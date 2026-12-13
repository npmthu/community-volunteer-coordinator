import { Crown, Medal, Trophy } from 'lucide-react';

import { formatNumber } from '../utils/dashboardFormatters';

interface PodiumVolunteer {
  rank: number;
  volunteerId: number;
  fullName: string;
  attendedShifts: number;
  attendanceRate: number | null;
}

interface VolunteerPodiumProps {
  data: readonly PodiumVolunteer[];
  loading?: boolean;
}

const podiumPositions = [
  {
    rank: 2,
    label: 'SECOND PLACE',
    height: 'h-20',
    color: 'var(--rank-silver)',
    background: 'var(--rank-silver-soft)',
    accent: 'var(--rank-silver-accent)',
    gradient: 'var(--rank-silver-gradient)',
  },
  {
    rank: 1,
    label: 'FIRST PLACE',
    height: 'h-28',
    color: 'var(--rank-gold)',
    background: 'var(--rank-gold-soft)',
    accent: 'var(--rank-gold-accent)',
    gradient: 'var(--rank-gold-gradient)',
  },
  {
    rank: 3,
    label: 'THIRD PLACE',
    height: 'h-14',
    color: 'var(--rank-bronze)',
    background: 'var(--rank-bronze-soft)',
    accent: 'var(--rank-bronze-accent)',
    gradient: 'var(--rank-bronze-gradient)',
  },
] as const;

function getInitials(fullName: string) {
  return fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
}

export function VolunteerPodium({ data, loading = false }: VolunteerPodiumProps) {
  if (data.length === 0) {
    return (
      <div
        role="status"
        className="flex min-h-48 flex-col items-center justify-center gap-3 text-muted-foreground"
      >
        <Trophy size={30} strokeWidth={1.5} />

        <p className="text-sm">
          {loading ? 'Loading volunteer ranking...' : 'No volunteer participation recorded'}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-4xl grid-cols-3 items-end gap-2 px-1 pb-3 pt-2 sm:gap-5 sm:px-6">
      {podiumPositions.map((position) => {
        const volunteer = data.find((item) => item.rank === position.rank);

        const isFirst = position.rank === 1;
        const Icon = isFirst ? Crown : Medal;

        return (
          <div key={position.rank} className="group flex min-w-0 flex-col items-center text-center">
            {volunteer ? (
              <div className="mb-4 flex w-full flex-col items-center gap-2">
                <Icon
                  size={isFirst ? 34 : 25}
                  strokeWidth={1.8}
                  style={{
                    color: position.accent,
                  }}
                />

                <div
                  className="relative rounded-full border border-dashed p-1.5"
                  style={{
                    borderColor: position.accent,
                  }}
                >
                  <div
                    className={`flex items-center justify-center rounded-full border-2 font-bold ${
                      isFirst
                        ? 'size-16 text-xl sm:size-20 sm:text-2xl'
                        : 'size-12 text-base sm:size-16 sm:text-xl'
                    }`}
                    style={{
                      backgroundColor: position.background,
                      borderColor: position.accent,
                      color: position.color,
                    }}
                  >
                    {getInitials(volunteer.fullName)}
                  </div>

                  <span
                    className="absolute bottom-0 right-0 flex size-6 items-center justify-center rounded-full border-2 border-card text-xs font-bold"
                    style={{
                      backgroundColor: position.color,
                      color: 'var(--card)',
                    }}
                  >
                    {position.rank}
                  </span>
                </div>

                <span
                  className="mt-1 text-[10px] font-bold tracking-wider"
                  style={{ color: position.color }}
                >
                  {position.label}
                </span>

                <p
                  title={volunteer.fullName}
                  className="w-full truncate text-xs font-semibold text-foreground sm:text-sm"
                >
                  {volunteer.fullName}
                </p>

                <div className="mt-1">
                  <p className="text-2xl font-bold tabular-nums text-foreground">
                    {formatNumber(volunteer.attendedShifts)}
                  </p>

                  <p className="mt-0.5 text-xs text-muted-foreground">Attended shifts</p>
                </div>
              </div>
            ) : (
              <div className="mb-4 flex min-h-40 flex-col items-center justify-center gap-2 text-muted-foreground">
                <Medal size={28} strokeWidth={1.5} />

                <span className="text-xs">Not ranked</span>
              </div>
            )}

            <div className="w-full">
              <div
                className="h-3"
                style={{
                  backgroundColor: volunteer ? position.background : 'var(--muted)',
                  clipPath: 'polygon(8% 0, 92% 0, 100% 100%, 0 100%)',
                }}
              />

              <div
                className={`relative flex w-full items-center justify-center overflow-hidden rounded-b-sm border ${position.height}`}
                style={{
                  background: volunteer ? position.gradient : 'var(--muted)',
                  borderColor: volunteer ? position.accent : 'var(--border)',
                  color: volunteer ? position.color : 'var(--muted-foreground)',
                }}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 w-3 opacity-15"
                  style={{
                    backgroundColor: position.color,
                  }}
                />

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-card opacity-60"
                />

                <span className="relative text-3xl font-extrabold tracking-tight tabular-nums sm:text-4xl">
                  {String(position.rank).padStart(2, '0')}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
