import { AlertCircle, CheckCheck, CheckCircle2, Clock, LoaderCircle, QrCode } from 'lucide-react';
import { cn } from '@/shared/utils/cn';
import type { VolunteerCheckInState } from '../../hooks/useVolunteerCheckIn';

export type VolunteerCheckInViewStatus =
  VolunteerCheckInState['status'] | 'INVALID_QR' | 'ACCESS_DENIED';

const errorAppearance = {
  title: 'Check-in failed',
  background: 'bg-destructive/10',
  foreground: 'text-destructive',
  icon: AlertCircle,
};

const appearances = {
  SUCCESS: {
    title: 'Check-in successful',
    background: 'bg-success-soft',
    foreground: 'text-success',
    icon: CheckCircle2,
  },
  CHECKING_IN: {
    title: 'Checking in...',
    background: 'bg-primary-soft',
    foreground: 'text-primary',
    icon: LoaderCircle,
  },
  EXPIRED: {
    title: 'QR code expired',
    background: 'bg-warning-soft',
    foreground: 'text-warning-foreground',
    icon: Clock,
  },
  ALREADY_CHECKED_IN: {
    title: 'Already checked in',
    background: 'bg-[var(--metric-attendance-soft)]',
    foreground: 'text-[var(--metric-attendance)]',
    icon: CheckCheck,
  },
  ERROR: errorAppearance,
  INVALID_QR: {
    ...errorAppearance,
    title: 'Invalid QR code',
  },
  ACCESS_DENIED: {
    ...errorAppearance,
    title: 'Access denied',
  },
} as const;

interface VolunteerCheckInBannerProps {
  status: VolunteerCheckInViewStatus;
}

export function VolunteerCheckInBanner({ status }: VolunteerCheckInBannerProps) {
  const appearance = appearances[status];
  const StatusIcon = appearance.icon;
  const isLoading = status === 'CHECKING_IN';

  return (
    <div
      className={cn(
        'space-y-4 px-5 pt-5 pb-6 text-center',
        appearance.background,
        appearance.foreground,
      )}
    >
      <div className="flex items-center justify-center gap-2 text-sm font-medium">
        <QrCode className="size-4" aria-hidden="true" />
        Attendance Check-in
      </div>

      <div className="flex justify-center py-1" aria-hidden="true">
        {status === 'ALREADY_CHECKED_IN' ? (
          <div className="flex size-14 items-center justify-center rounded-full border-2 border-current">
            <StatusIcon className="size-8" strokeWidth={1.5} />
          </div>
        ) : (
          <StatusIcon
            className={cn('size-14', isLoading && 'motion-safe:animate-spin')}
            strokeWidth={1.5}
          />
        )}
      </div>

      <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{appearance.title}</h1>
    </div>
  );
}
