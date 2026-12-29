import { ChevronDown, LogOut, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import logo from '../../../assets/logo.svg';
import { UserAvatar } from '@/shared/components/UserAvatar';
import './Header.css';
import { HeaderNotificationsSlot } from '@/features/notifications/components/HeaderNotificationsSlot';
import { NOTIFICATIONS_ROUTE, navigateToUrl } from '@/app/router';

type VolunteerHeaderProps = {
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
  { label: 'Events', to: '/volunteer/events' },
  { label: 'Schedule', to: '/volunteer/schedule' },
];

export function VolunteerHeader({
  user,
  onSignOut,
  isSigningOut = false,
  minimal = false,
}: VolunteerHeaderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const showNavLinks = !minimal && pathname !== '/volunteer/homepage';

  const displayName = user.fullName || 'Volunteer';
  const role = user.role?.trim().toUpperCase() || 'VOLUNTEER';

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
      <nav className="flex w-full items-center justify-between gap-4 pl-2 pr-6 py-1.5">
        <div className="flex shrink-0 items-center">
          <NavLink to="/volunteer/homepage" className="flex shrink-0 items-center gap-2">
            <img src={logo} alt="CoordiNet logo" className="coordi-logo-mark object-contain" />
            <span className="coordi-logo">CoordiNet</span>
          </NavLink>
        </div>

        <div className="hidden flex-1 items-center justify-center lg:flex">
          {showNavLinks && (
            <div className="flex items-center gap-12 xl:gap-20">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `whitespace-nowrap transition ${isActive ? 'is-active' : ''} coordi-nav-link`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-4">
          <div className="text-yellow-300">
            <HeaderNotificationsSlot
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

                  <span className="mt-2 inline-flex rounded-full bg-secondary px-2 py-1 text-xs font-bold uppercase text-primary">
                    {role}
                  </span>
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

export default VolunteerHeader;
