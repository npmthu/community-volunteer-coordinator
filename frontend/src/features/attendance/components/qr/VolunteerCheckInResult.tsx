import { ArrowLeft, RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/shared/components/Button';
import { cn } from '@/shared/utils/cn';
import { useVolunteerCheckIn } from '../../hooks/useVolunteerCheckIn';
import type { VolunteerCheckInState } from '../../hooks/useVolunteerCheckIn';
import { VolunteerCheckInBanner, type VolunteerCheckInViewStatus } from './VolunteerCheckInBanner';
import { VolunteerCheckInDetails } from './VolunteerCheckInDetails';

interface VolunteerCheckInResultProps {
  qrToken: string;
  volunteerId: number;
}

interface VolunteerCheckInCardProps {
  status: VolunteerCheckInViewStatus;
  children: ReactNode;
  backTo?: string;
  backLabel?: string;
  onRetry?: () => void;
}

interface VolunteerCheckInNoticeProps {
  status: 'INVALID_QR' | 'ACCESS_DENIED';
}

function getGuidance(state: VolunteerCheckInState) {
  switch (state.status) {
    case 'CHECKING_IN':
      return {
        message: 'Please wait while we verify your attendance.',
        note: 'Keep this page open.',
      };

    case 'EXPIRED':
      return {
        message: 'The check-in window has ended.',
        note: 'Please contact your coordinator for assistance.',
      };

    case 'ALREADY_CHECKED_IN':
      return {
        message: 'An attendance record already exists for this shift.',
        note: 'Contact your coordinator if you need to verify your attendance.',
      };

    case 'ERROR':
      return {
        message: state.message,
        note: undefined,
      };

    case 'SUCCESS':
      return null;
  }
}

function VolunteerCheckInCard({
  status,
  children,
  backTo = '/volunteer/homepage',
  backLabel = 'Back to Home',
  onRetry,
}: VolunteerCheckInCardProps) {
  const isLoading = status === 'CHECKING_IN';

  return (
    <section className="mx-auto flex min-h-[65vh] w-full max-w-[406px] items-center justify-center px-4 py-10">
      <div
        className={cn(
          'w-full overflow-hidden rounded-sm border border-border bg-card text-card-foreground shadow-elevated',
          !isLoading && 'coordinator-theme',
        )}
        aria-busy={isLoading}
      >
        <div role="status" aria-live="polite" aria-atomic="true">
          <VolunteerCheckInBanner status={status} />
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          {children}

          {!isLoading && (
            <div className="space-y-4">
              {onRetry && (
                <Button type="button" className="h-11 w-full rounded-sm" onClick={onRetry}>
                  <RefreshCw aria-hidden="true" />
                  Try again
                </Button>
              )}

              <div className="flex justify-center border-t border-border pt-3">
                <Button asChild variant="link" className="h-9 gap-2 px-3 text-primary">
                  <Link to={backTo}>
                    <ArrowLeft aria-hidden="true" />
                    {backLabel}
                  </Link>
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function VolunteerCheckInNotice({ status }: VolunteerCheckInNoticeProps) {
  const isInvalidQR = status === 'INVALID_QR';

  return (
    <VolunteerCheckInCard
      status={status}
      backTo={isInvalidQR ? '/events' : '/'}
      backLabel={isInvalidQR ? 'Back to Events' : 'Home'}
    >
      <p className="text-sm font-medium leading-relaxed text-foreground">
        {isInvalidQR
          ? 'Please scan a valid QR code provided by your coordinator.'
          : 'QR check-in is only available to volunteers.'}
      </p>
    </VolunteerCheckInCard>
  );
}

export function VolunteerCheckInResult({ qrToken, volunteerId }: VolunteerCheckInResultProps) {
  const { state, retry } = useVolunteerCheckIn(qrToken, volunteerId);

  const isLoading = state.status === 'CHECKING_IN';
  const canRetry = state.status === 'ERROR' && state.canRetry;
  const guidance = getGuidance(state);

  return (
    <VolunteerCheckInCard status={state.status} onRetry={canRetry ? retry : undefined}>
      {state.status === 'SUCCESS' ? (
        <VolunteerCheckInDetails attendance={state.attendance} />
      ) : (
        guidance && (
          <div className={cn('space-y-2', isLoading && 'text-center')}>
            <p className="text-sm font-medium leading-relaxed text-foreground">
              {guidance.message}
            </p>

            {guidance.note && (
              <p className="text-sm leading-relaxed text-muted-foreground">{guidance.note}</p>
            )}
          </div>
        )
      )}
    </VolunteerCheckInCard>
  );
}
