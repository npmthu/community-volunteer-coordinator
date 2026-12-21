import { Bell } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/Popover';

interface NotificationBellProps {
  unreadCount: number;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  popoverContent: ReactNode;
  icon?: ReactNode;
}

function formatUnreadBadge(count: number): string | null {
  if (count <= 0) return null;
  if (count > 99) return '99+';
  return String(count);
}

export function NotificationBell({
  unreadCount,
  isOpen,
  onToggle,
  onClose,
  popoverContent,
  icon,
}: NotificationBellProps) {
  const badgeText = formatUnreadBadge(unreadCount);

  return (
    <Popover
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onClose();
        }
      }}
    >
      <PopoverTrigger asChild>
        <div className="inline-flex">
          <Button
            type="button"
            variant="ghost"
            aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
            aria-expanded={isOpen}
            onClick={onToggle}
            className="relative rounded-full p-2 text-yellow-300 hover:bg-white/10 hover:text-yellow-200"
          >
            {icon ?? <Bell className="h-5 w-5" />}
            {badgeText && (
              <Badge
                aria-hidden="true"
                className="pointer-events-none absolute -top-1 -right-1 min-w-[1.25rem] px-1 text-[10px] leading-4"
              >
                {badgeText}
              </Badge>
            )}
          </Button>
        </div>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        side="bottom"
        sideOffset={8}
        className="z-[60] w-auto border-0 bg-transparent p-0 shadow-none"
      >
        {popoverContent}
      </PopoverContent>
    </Popover>
  );
}
