import { ChevronDown, LogOut, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { UserAvatar } from './UserAvatar';
import logo from '../../assets/logo.svg';
import { HeaderNotificationsSlot } from '@/features/notifications/components/HeaderNotificationsSlot';
import { NOTIFICATIONS_ROUTE, navigateToUrl } from '@/features/notifications/navigation';

type CoordinatorHeaderProps = {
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
}: CoordinatorHeaderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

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
    <header className="sticky top-0 z-50 border-b border-slate-700 bg-[#2F4F3A] text-white shadow-lg">
      <nav className="mx-auto flex w-full max-w-7xl items-center gap-6 px-6 py-3 sm:px-10">
        {/* Logo */}
        <div className="shrink-0">
          <NavLink
            to="/coordinator/homepage"
            className="flex items-center gap-2 text-lg font-bold text-white"
          >
            <img src={logo} alt="CoordiNet logo" className="h-8 w-8 object-contain" />
            <span>CoordiNet</span>
          </NavLink>
        </div>

        {/* 6 menu dàn đều ở giữa */}
        <div className="hidden min-w-0 flex-1 items-center justify-evenly lg:flex">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `whitespace-nowrap px-2 text-sm transition ${
                  isActive ? 'font-semibold text-white' : 'text-slate-300 hover:text-white'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>

        {/* Bell + Avatar bên phải */}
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

                  {user.role && (
                    <span className="mt-2 inline-flex rounded-full bg-[#E1EBDD] px-2 py-1 text-[10px] font-bold uppercase text-[#3D552C]">
                      {user.role}
                    </span>
                  )}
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

export default CoordinatorHeader;
