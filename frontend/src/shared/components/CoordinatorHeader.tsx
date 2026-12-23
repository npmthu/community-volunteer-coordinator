import { Bell, ChevronDown, LogOut, MessageCircle, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { HEADER_UI } from '../../theme/uiSchema';
import { UserAvatar } from './UserAvatar';
import logo from '../../assets/logo.svg';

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
];

export function CoordinatorHeader({
  user,
  onSignOut,
  isSigningOut = false,
}: CoordinatorHeaderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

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
    <header className={HEADER_UI.bar}>
      <nav className={HEADER_UI.nav}>
        {/* Logo + Brand sát bên trái */}
        <div className={HEADER_UI.brandGroup}>
          <NavLink to="/coordinator/homepage" className={HEADER_UI.brandLink}>
            <img src={logo} alt="CoordiNet logo" className={HEADER_UI.logo} />
            <span className={HEADER_UI.brand}>CoordiNet</span>
          </NavLink>
        </div>

        {/* NavLink trải đều ở giữa */}
        <div className={HEADER_UI.navList}>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `${HEADER_UI.navItem} ${isActive ? HEADER_UI.navItemActive : ''}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>

        {/* Chat + Bell + Greeting + Avatar bên phải */}
        <div className={HEADER_UI.actionGroup}>
          <Link
            to="/coordinator/communication"
            aria-label="Communication"
            className={HEADER_UI.iconButton}
          >
            <MessageCircle className="h-5 w-5" />
          </Link>

          <button
            type="button"
            aria-label="Notifications"
            className={HEADER_UI.iconButton}
          >
            <Bell className="h-5 w-5" />
          </button>

          <span className={HEADER_UI.greeting}>Hello, {displayName}</span>

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setIsOpen((value) => !value)}
              aria-expanded={isOpen}
              aria-haspopup="menu"
              aria-label="Open account menu"
              className="flex items-center gap-1 rounded-full p-1 transition hover:bg-[#E1EBDD]/50"
            >
              <UserAvatar name={user.fullName} avatarUrl={user.avatarUrl} size="xs" />

              <ChevronDown
                className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {isOpen && (
              <div role="menu" className={HEADER_UI.accountPopup}>
                <div className="border-b border-slate-100 px-3 py-2">
                  <p className="truncate text-sm font-semibold text-slate-900">{displayName}</p>
                  {user.email && (
                    <p className="truncate text-xs text-slate-500">{user.email}</p>
                  )}
                  {user.role && (
                    <span
                      className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${HEADER_UI.roleBadge}`}
                    >
                      {user.role}
                    </span>
                  )}
                </div>

                <div className="pt-1">
                  <Link
                    role="menuitem"
                    to="/coordinator/profile"
                    onClick={() => setIsOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <User className="h-4 w-4" />
                    Profile
                  </Link>

                  <button
                    type="button"
                    role="menuitem"
                    disabled={isSigningOut}
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    <LogOut className="h-4 w-4" />
                    {isSigningOut ? 'Signing out...' : 'Sign out'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}

export default CoordinatorHeader;
