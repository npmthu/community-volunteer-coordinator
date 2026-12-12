import { Button } from '@/shared/components/Button';
import type { CoordinatorQRButtonState } from '../../attendance.types';

interface QRCheckInButtonProps {
  buttonState: CoordinatorQRButtonState;
  allowedFromLabel?: string;
  onClick: () => void;
}

export function QRCheckInButton({ buttonState, allowedFromLabel, onClick }: QRCheckInButtonProps) {
  const isDisabled =
    buttonState === 'NOT_SELECTED' || buttonState === 'NOT_AVAILABLE' || buttonState === 'EXPIRED';

  const getLabel = () => {
    if (buttonState === 'NOT_SELECTED') return 'QR Check in';
    if (buttonState === 'NOT_AVAILABLE') {
      return allowedFromLabel ? `Opens at ${allowedFromLabel}` : 'QR Check in';
    }
    if (buttonState === 'ACTIVE') return 'View QR';
    if (buttonState === 'EXPIRED') return 'QR Expired';
    return 'QR Check in';
  };

  const getTitle = () => {
    if (buttonState === 'NOT_SELECTED') {
      return 'Chọn một Shift cụ thể để mở QR Check-in';
    }
    if (buttonState === 'NOT_AVAILABLE') {
      return `Chưa đến khung giờ mở check-in (${allowedFromLabel ?? 'chưa khả dụng'})`;
    }
    if (buttonState === 'EXPIRED') {
      return 'Đã hết hạn check-in cho ca này';
    }
    return 'Mở cửa sổ QR Check-in';
  };

  return (
    <Button
      type="button"
      disabled={isDisabled}
      title={getTitle()}
      onClick={onClick}
      className="h-10 rounded-lg bg-[#3d5a36] px-5 text-white hover:bg-[#31492b] disabled:cursor-not-allowed disabled:opacity-50"
    >
      {getLabel()}
    </Button>
  );
}
