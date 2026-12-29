import { Clock, Lock, QrCode } from 'lucide-react';
import { Button } from '@/shared/components/Button';
import type { CoordinatorQRButtonState } from '../../attendance.types';

interface QRCheckInButtonProps {
  buttonState: CoordinatorQRButtonState;
  allowedFromLabel?: string;
  disabled?: boolean;
  onClick: () => void;
}

export function QRCheckInButton({
  buttonState,
  allowedFromLabel,
  disabled = false,
  onClick,
}: QRCheckInButtonProps) {
  const isDisabled =
    disabled ||
    buttonState === 'NOT_SELECTED' ||
    buttonState === 'NOT_AVAILABLE' ||
    buttonState === 'EXPIRED';

  const getConfig = () => {
    switch (buttonState) {
      case 'NOT_SELECTED':
        return {
          label: 'QR Check-in',
          title: 'Select a shift to open QR check-in',
          icon: QrCode,
          style: 'bg-secondary text-secondary-foreground',
        };

      case 'NOT_AVAILABLE':
        return {
          label: allowedFromLabel ? `Opens at ${allowedFromLabel}` : 'QR Check-in',
          title: 'QR check-in is currently unavailable',
          icon: Clock,
          style: 'bg-warning text-foreground',
        };

      case 'NOT_OPENED':
        return {
          label: 'Generate QR Code',
          title: 'Generate a QR code for this shift',
          icon: QrCode,
          style: 'bg-primary text-primary-foreground enabled:hover:bg-primary-hover',
        };

      case 'ACTIVE':
        return {
          label: 'View QR Code',
          title: 'View the active QR check-in code',
          icon: QrCode,
          style: 'bg-success text-success-foreground enabled:hover:bg-success/90',
        };

      case 'EXPIRED':
        return {
          label: 'Check-in Closed',
          title: 'The check-in period has ended',
          icon: Lock,
          style: 'bg-destructive text-destructive-foreground',
        };
    }
  };

  const config = getConfig();
  const Icon = config.icon;

  return (
    <Button
      type="button"
      variant={null}
      disabled={isDisabled}
      title={config.title}
      onClick={onClick}
      className={`
        coordinator-theme
        h-10 w-[190px] shrink-0 gap-2 rounded-lg
        px-4 text-sm font-semibold shadow-sm
        disabled:pointer-events-none
        disabled:opacity-100
        [&_svg]:size-5
        ${config.style}
      `}
    >
      <Icon aria-hidden="true" />
      <span>{config.label}</span>
    </Button>
  );
}
