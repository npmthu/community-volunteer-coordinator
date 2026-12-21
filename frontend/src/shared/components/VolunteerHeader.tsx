import { ChevronDown, LogOut, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import logo from '../../assets/logo.svg';
import { UserAvatar } from './UserAvatar';
import { HeaderNotificationsSlot } from '@/features/notifications/components/HeaderNotificationsSlot';
import { NOTIFICATIONS_ROUTE, navigateToUrl } from '@/features/notifications/navigation';

type VolunteerHeaderProps = {
  user: {
    fullName?: string | null;
    email?: string | null;
    avatarUrl?: string | null;
    role?: string | null;
  };
  onSignOut?: () => void;
  isSigningOut?: boolean;
};

const navItems = [
  { label: 'Home', to: '/volunteer/homepage' },
  { label: 'Events', to: '/events' },
  { label: 'Schedule', to: '/volunteer/schedule' },
];

export function VolunteerHeader({ user, onSignOut, isSigningOut = false }: VolunteerHeaderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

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
    <header className="sticky top-0 z-50 border-b border-slate-700 bg-[#18251D] text-white shadow-lg">
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-6 py-3">
        <div className="flex min-w-0 items-center gap-6">
          <NavLink
            to="/volunteer/homepage"
            className="flex shrink-0 items-center gap-2 text-lg font-bold text-white"
          >
            <img src={logo} alt="CoordiNet logo" className="h-8 w-8 object-contain" />
            <span>CoordiNet</span>
          </NavLink>

          <div className="hidden items-center gap-5 lg:flex">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `text-sm transition ${
                    isActive ? 'font-semibold text-white' : 'text-slate-300 hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-4">
          <div className="text-yellow-300">
            <HeaderNotificationsSlot
              enabled
              onNavigate={(url) => navigateToUrl(url, navigate)}
              onSeeAll={() => navigateToUrl(NOTIFICATIONS_ROUTE, navigate)}
            />
          </div>

          <span className="hidden text-sm font-medium text-white md:inline">
            Hello, {displayName}
          </span>

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setIsOpen((value) => !value)}
              aria-expanded={isOpen}
              aria-haspopup="menu"
              aria-label="Open account menu"
              className="flex items-center gap-1 rounded-full p-1 transition hover:bg-white/10"
            >
              <UserAvatar name={user.fullName} avatarUrl={user.avatarUrl} size="xs" />

              <ChevronDown
                className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {isOpen && (
              <div
                role="menu"
                className="absolute right-0 z-50 mt-2 w-60 rounded-2xl bg-white p-2 text-slate-800 shadow-xl"
              >
                <div className="rounded-xl bg-slate-50 px-3 py-2">
                  <p className="truncate text-sm font-bold">{displayName}</p>

                  {user.email && <p className="truncate text-xs text-slate-500">{user.email}</p>}

                  <span className="mt-2 inline-flex rounded-full bg-[#E1EBDD] px-2 py-1 text-[10px] font-bold uppercase text-[#3D552C]">
                    {role}
                  </span>
                </div>

                <Link
                  to="/profile"
                  onClick={() => setIsOpen(false)}
                  className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold hover:bg-slate-100"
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
