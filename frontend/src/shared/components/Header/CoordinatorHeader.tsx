import { ChevronDown, LogOut, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { UserAvatar } from '@/shared/components/UserAvatar';
import logo from '../../../assets/logo.svg';
import './Header.css';
import { HeaderNotificationsSlot } from '@/features/notifications/components/HeaderNotificationsSlot';
import { NOTIFICATIONS_ROUTE, navigateToUrl } from '@/app/router';
import { notificationsDataSource } from '@/features/notifications/notifications.dataSource';

type CoordinatorHeaderProps = {
  user: {
    fullName?: string | null;
    email?: string | null;
    avatarUrl?: string | null;
    role?: string | null;
  };
  onSignOut?: () => void;
  isSigningOut?: boolean;
  minimal?: boolean;
};

const navItems = [
  { label: 'Events', to: '/coordinator/events' },
  { label: 'Schedule', to: '/coordinator/schedules' },
  { label: 'Attendance', to: '/coordinator/attendance' },
  { label: 'Volunteers', to: '/coordinator/volunteers' },
  { label: 'Dashboard', to: '/coordinator/dashboard' },
  { label: 'Communication', to: '/coordinator/communication' },
];

export function CoordinatorHeader({
  user,
  onSignOut,
  isSigningOut = false,
  minimal = false,
}: CoordinatorHeaderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const showNavLinks = !minimal && pathname !== '/coordinator/homepage';

  const displayName = user.fullName || 'Coordinator';

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  function handleLogout() {
    setIsOpen(false);
    onSignOut?.();
  }

  return (
    <header className="coordi-topbar sticky top-0 z-50 border-b">
      <nav className="mx-auto flex min-h-[3.75rem] w-full max-w-[1380px] items-center justify-between gap-6 px-6 py-1.5">
        {/* Logo */}
        <div className="shrink-0">
          <NavLink to="/coordinator/homepage" className="flex items-center gap-2">
            <img src={logo} alt="CoordiNet logo" className="coordi-logo-mark object-contain" />
            <span className="coordi-logo">CoordiNet</span>
          </NavLink>
        </div>

        {/* 6 menu dàn đều ở giữa */}
        {showNavLinks && (
          <div className="hidden min-w-0 flex-1 items-center justify-evenly lg:flex">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `whitespace-nowrap px-2 coordi-nav-link ${isActive ? 'is-active' : ''}`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        )}

        {/* Bell + Avatar bên phải */}
        <div className="flex shrink-0 items-center gap-4">
          <div className="text-yellow-300">
            <HeaderNotificationsSlot
              dataSource={notificationsDataSource}
              enabled
              onNavigate={(url) => navigateToUrl(url, navigate)}
              onSeeAll={() => navigateToUrl(NOTIFICATIONS_ROUTE, navigate)}
            />
          </div>

          <span className="coordi-greeting hidden md:inline">Hello, {displayName}</span>

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setIsOpen((value) => !value)}
              aria-expanded={isOpen}
              aria-haspopup="menu"
              aria-label="Open account menu"
              className="flex items-center gap-1 rounded-full p-1 transition hover:bg-accent"
            >
              <UserAvatar name={user.fullName} avatarUrl={user.avatarUrl} size="xs" />

              <ChevronDown
                className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {isOpen && (
              <div
                role="menu"
                className="absolute right-0 z-50 mt-2 w-60 rounded-2xl bg-popover p-2 text-popover-foreground shadow-xl"
              >
                <div className="rounded-xl bg-muted px-3 py-2">
                  <p className="truncate text-sm font-bold">{displayName}</p>

                  {user.email && (
                    <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                  )}

                  {user.role && (
                    <span className="mt-2 inline-flex rounded-full bg-secondary px-2 py-1 text-xs font-bold uppercase text-primary">
                      {user.role}
                    </span>
                  )}
                </div>

                <Link
                  to="/profile"
                  onClick={() => setIsOpen(false)}
                  className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold hover:bg-accent"
                >
                  <User className="h-4 w-4" />
                  Profile
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={isSigningOut}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  <LogOut className="h-4 w-4" />
                  {isSigningOut ? 'Logging out...' : 'Logout'}
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}

export default CoordinatorHeader;
