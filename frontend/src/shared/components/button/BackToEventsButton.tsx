import { Link } from 'react-router-dom';
import { cn } from '@/shared/utils/cn';
import { LinkButton } from './LinkButton';

interface BackToEventsButtonProps {
  className?: string;
  to?: string;
  label?: string;
}

export function BackToEventsButton({
  className,
  to = '/coordinator/events',
  label = 'Back to Events',
}: BackToEventsButtonProps) {
  return (
    <LinkButton
      asChild
      variant="link"
      className={cn(
        'px-0 inline-flex items-center gap-1 no-underline hover:underline underline-offset-4',
        className,
      )}
    >
      <Link to={to}>← {label}</Link>
    </LinkButton>
  );
}
